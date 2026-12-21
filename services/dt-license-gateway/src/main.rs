use aes_gcm::{
    aead::{Aead, KeyInit, Payload},
    Aes256Gcm, Nonce,
};
use axum::{
    extract::State,
    http::{header, HeaderName, HeaderValue, Method, StatusCode},
    response::IntoResponse,
    routing::{get, post},
    Json, Router,
};
use base64::{engine::general_purpose::STANDARD as BASE64, Engine};
use chrono::Utc;
use rand::{rngs::OsRng, RngCore};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use sqlx::{
    sqlite::{SqliteConnectOptions, SqlitePoolOptions},
    SqlitePool,
};
use std::{
    env,
    net::SocketAddr,
    str::FromStr,
    sync::{Arc, Mutex},
    time::{Duration, Instant},
};
use tower_http::{
    cors::{AllowOrigin, CorsLayer},
    limit::RequestBodyLimitLayer,
    set_header::SetResponseHeaderLayer,
    trace::TraceLayer,
};
use tracing::{error, info};
use uuid::Uuid;

const GENESIS_HASH: &str = "0000000000000000000000000000000000000000000000000000000000000000";
const MAX_BODY_BYTES: usize = 16 * 1024;
const KEY_VERSION_DEFAULT: i64 = 1;

#[derive(Clone)]
struct AppState {
    db: SqlitePool,
    cipher: Arc<Aes256Gcm>,
    key_version: i64,
    limiter: Arc<GlobalLimiter>,
}

struct GlobalLimiter {
    state: Mutex<Bucket>,
    capacity: f64,
    refill_per_second: f64,
}

struct Bucket {
    tokens: f64,
    last: Instant,
}

impl GlobalLimiter {
    fn new(capacity: f64, refill_per_second: f64) -> Self {
        Self {
            state: Mutex::new(Bucket {
                tokens: capacity,
                last: Instant::now(),
            }),
            capacity,
            refill_per_second,
        }
    }

    fn allow(&self) -> bool {
        let Ok(mut bucket) = self.state.lock() else {
            return false;
        };
        let now = Instant::now();
        let elapsed = now.duration_since(bucket.last).as_secs_f64();
        bucket.tokens = (bucket.tokens + elapsed * self.refill_per_second).min(self.capacity);
        bucket.last = now;
        if bucket.tokens < 1.0 {
            return false;
        }
        bucket.tokens -= 1.0;
        true
    }
}

#[derive(Debug, Deserialize)]
#[serde(deny_unknown_fields)]
struct InquiryInput {
    contact_name: String,
    email: String,
    organization: Option<String>,
    asset: String,
    engagement: String,
    intended_use: String,
    deployment: String,
    region: Option<String>,
    message: String,
    consent: bool,
    #[serde(default)]
    website: String,
}

#[derive(Debug, Serialize)]
struct SealedInquiry {
    contact_name: String,
    email: String,
    organization: Option<String>,
    asset: String,
    engagement: String,
    intended_use: String,
    deployment: String,
    region: Option<String>,
    message: String,
    consent: bool,
}

#[derive(Debug, Serialize)]
struct Accepted {
    status: &'static str,
    reference: String,
}

#[derive(Debug, Serialize)]
struct Health {
    status: &'static str,
    service: &'static str,
    storage: &'static str,
}

fn required(name: &str) -> Result<String, std::io::Error> {
    env::var(name).map_err(|_| {
        std::io::Error::new(
            std::io::ErrorKind::NotFound,
            format!("Required environment variable {name} is not set"),
        )
    })
}

fn parse_origins(raw: &str) -> Result<Vec<String>, std::io::Error> {
    let invalid = |message: String| std::io::Error::new(std::io::ErrorKind::InvalidInput, message);
    let origins: Vec<String> = raw
        .split(',')
        .map(str::trim)
        .filter(|v| !v.is_empty())
        .map(str::to_owned)
        .collect();
    if origins.is_empty() {
        return Err(invalid(
            "DT_LICENSE_ALLOWED_ORIGINS must contain exact origins".into(),
        ));
    }
    for origin in &origins {
        let parsed =
            url::Url::parse(origin).map_err(|_| invalid(format!("Invalid origin: {origin}")))?;
        if !matches!(parsed.scheme(), "https" | "http")
            || parsed.origin().ascii_serialization() != *origin
            || parsed.path() != "/"
            || parsed.query().is_some()
            || parsed.fragment().is_some()
        {
            return Err(invalid(format!(
                "Origin must be scheme + host + optional port only: {origin}"
            )));
        }
    }
    Ok(origins)
}

fn bounded_text(value: &str, min: usize, max: usize) -> bool {
    let value = value.trim();
    value.len() >= min
        && value.len() <= max
        && !value
            .chars()
            .any(|c| c.is_control() && c != '\n' && c != '\t')
}

fn valid_email(value: &str) -> bool {
    if value.len() > 254 || value.chars().any(char::is_whitespace) {
        return false;
    }
    let mut parts = value.split('@');
    let Some(local) = parts.next() else {
        return false;
    };
    let Some(domain) = parts.next() else {
        return false;
    };
    parts.next().is_none()
        && !local.is_empty()
        && local.len() <= 64
        && domain.len() <= 253
        && domain.contains('.')
        && !domain.starts_with('.')
        && !domain.ends_with('.')
        && domain
            .split('.')
            .all(|label| !label.is_empty() && !label.starts_with('-') && !label.ends_with('-'))
}

fn validate(input: &InquiryInput) -> Result<(), &'static str> {
    if !bounded_text(&input.contact_name, 2, 120) {
        return Err("Contact name must be 2–120 characters.");
    }
    if !valid_email(&input.email) {
        return Err("A valid contact email is required.");
    }
    if input
        .organization
        .as_ref()
        .is_some_and(|v| !v.trim().is_empty() && !bounded_text(v, 1, 160))
    {
        return Err("Organization exceeds the allowed length.");
    }
    if !bounded_text(&input.asset, 2, 120) {
        return Err("Select or identify a technology asset.");
    }
    if !matches!(
        input.engagement.as_str(),
        "licensing" | "evaluation" | "integration" | "research" | "engineering"
    ) {
        return Err("Select a supported engagement type.");
    }
    if !bounded_text(&input.intended_use, 10, 1200) {
        return Err("Intended use must be 10–1,200 characters.");
    }
    if !matches!(
        input.deployment.as_str(),
        "self-hosted" | "on-premises" | "isolated" | "private-cloud" | "undecided"
    ) {
        return Err("Select a supported deployment environment.");
    }
    if input
        .region
        .as_ref()
        .is_some_and(|v| !v.trim().is_empty() && !bounded_text(v, 1, 120))
    {
        return Err("Region exceeds the allowed length.");
    }
    if !bounded_text(&input.message, 10, 4000) {
        return Err("Message must be 10–4,000 characters.");
    }
    if !input.consent {
        return Err("Consent is required to process this inquiry.");
    }
    Ok(())
}

async fn initialize(db: &SqlitePool) -> Result<(), sqlx::Error> {
    sqlx::query("PRAGMA journal_mode=WAL").execute(db).await?;
    sqlx::query("PRAGMA foreign_keys=ON").execute(db).await?;
    sqlx::query("PRAGMA synchronous=FULL").execute(db).await?;
    sqlx::query("PRAGMA secure_delete=ON").execute(db).await?;
    sqlx::query(
        "CREATE TABLE IF NOT EXISTS sealed_inquiries (
            inquiry_id TEXT PRIMARY KEY,
            created_at TEXT NOT NULL,
            key_version INTEGER NOT NULL,
            nonce BLOB NOT NULL CHECK(length(nonce)=12),
            ciphertext BLOB NOT NULL,
            state TEXT NOT NULL DEFAULT 'received' CHECK(state IN ('received','reviewed','qualified','declined','closed'))
        )"
    ).execute(db).await?;
    sqlx::query(
        "CREATE INDEX IF NOT EXISTS idx_sealed_inquiries_created ON sealed_inquiries(created_at)",
    )
    .execute(db)
    .await?;
    sqlx::query(
        "CREATE TABLE IF NOT EXISTS intake_audit (
            sequence INTEGER PRIMARY KEY AUTOINCREMENT,
            event_id TEXT NOT NULL UNIQUE,
            event_type TEXT NOT NULL,
            occurred_at TEXT NOT NULL,
            payload_hash TEXT NOT NULL,
            previous_hash TEXT NOT NULL,
            event_hash TEXT NOT NULL UNIQUE
        )",
    )
    .execute(db)
    .await?;
    sqlx::query("CREATE TRIGGER IF NOT EXISTS intake_audit_no_update BEFORE UPDATE ON intake_audit BEGIN SELECT RAISE(ABORT, 'audit is append-only'); END").execute(db).await?;
    sqlx::query("CREATE TRIGGER IF NOT EXISTS intake_audit_no_delete BEFORE DELETE ON intake_audit BEGIN SELECT RAISE(ABORT, 'audit is append-only'); END").execute(db).await?;
    Ok(())
}

async fn health(State(state): State<AppState>) -> impl IntoResponse {
    match sqlx::query("SELECT 1").execute(&state.db).await {
        Ok(_) => (
            StatusCode::OK,
            Json(Health {
                status: "ok",
                service: "dt-license-gateway",
                storage: "ok",
            }),
        )
            .into_response(),
        Err(_) => (
            StatusCode::SERVICE_UNAVAILABLE,
            Json(Health {
                status: "degraded",
                service: "dt-license-gateway",
                storage: "unavailable",
            }),
        )
            .into_response(),
    }
}

async fn submit(
    State(state): State<AppState>,
    Json(input): Json<InquiryInput>,
) -> impl IntoResponse {
    if !state.limiter.allow() {
        return (
            StatusCode::TOO_MANY_REQUESTS,
            "Submission rate exceeded. Please retry later.",
        )
            .into_response();
    }

    // Honeypot submissions receive a generic accepted response but are never persisted.
    if !input.website.trim().is_empty() {
        return (
            StatusCode::ACCEPTED,
            Json(Accepted {
                status: "received",
                reference: "pending".into(),
            }),
        )
            .into_response();
    }

    if let Err(message) = validate(&input) {
        return (StatusCode::UNPROCESSABLE_ENTITY, message).into_response();
    }

    let record = SealedInquiry {
        contact_name: input.contact_name.trim().to_owned(),
        email: input.email.trim().to_owned(),
        organization: input
            .organization
            .map(|v| v.trim().to_owned())
            .filter(|v| !v.is_empty()),
        asset: input.asset.trim().to_owned(),
        engagement: input.engagement,
        intended_use: input.intended_use.trim().to_owned(),
        deployment: input.deployment,
        region: input
            .region
            .map(|v| v.trim().to_owned())
            .filter(|v| !v.is_empty()),
        message: input.message.trim().to_owned(),
        consent: input.consent,
    };

    let plaintext = match serde_json::to_vec(&record) {
        Ok(bytes) => bytes,
        Err(err) => {
            error!(error=%err, "inquiry serialization failed");
            return StatusCode::INTERNAL_SERVER_ERROR.into_response();
        }
    };

    let inquiry_id = Uuid::new_v4();
    let created_at = Utc::now().to_rfc3339();
    let mut nonce_bytes = [0u8; 12];
    OsRng.fill_bytes(&mut nonce_bytes);
    let aad = format!("{inquiry_id}:{}", state.key_version);
    let ciphertext = match state.cipher.encrypt(
        Nonce::from_slice(&nonce_bytes),
        Payload {
            msg: plaintext.as_ref(),
            aad: aad.as_bytes(),
        },
    ) {
        Ok(bytes) => bytes,
        Err(_) => {
            error!("inquiry encryption failed");
            return StatusCode::INTERNAL_SERVER_ERROR.into_response();
        }
    };
    let payload_hash = format!("{:x}", Sha256::digest(&ciphertext));

    let mut tx = match state.db.begin().await {
        Ok(tx) => tx,
        Err(err) => {
            error!(error=%err, "intake transaction start failed");
            return StatusCode::SERVICE_UNAVAILABLE.into_response();
        }
    };

    let previous_hash: String = match sqlx::query_scalar(
        "SELECT event_hash FROM intake_audit ORDER BY sequence DESC LIMIT 1",
    )
    .fetch_optional(&mut *tx)
    .await
    {
        Ok(Some(hash)) => hash,
        Ok(None) => GENESIS_HASH.to_owned(),
        Err(err) => {
            error!(error=%err, "audit chain read failed");
            return StatusCode::SERVICE_UNAVAILABLE.into_response();
        }
    };

    let event_id = Uuid::new_v4().to_string();
    let event_hash = format!(
        "{:x}",
        Sha256::digest(
            format!("{previous_hash}|{event_id}|inquiry_received|{created_at}|{payload_hash}")
                .as_bytes()
        )
    );

    let inserted = sqlx::query(
        "INSERT INTO sealed_inquiries(inquiry_id,created_at,key_version,nonce,ciphertext) VALUES(?,?,?,?,?)"
    )
    .bind(inquiry_id.to_string())
    .bind(&created_at)
    .bind(state.key_version)
    .bind(nonce_bytes.to_vec())
    .bind(ciphertext)
    .execute(&mut *tx).await;

    if let Err(err) = inserted {
        error!(error=%err, "sealed inquiry insert failed");
        return StatusCode::SERVICE_UNAVAILABLE.into_response();
    }

    let audit = sqlx::query(
        "INSERT INTO intake_audit(event_id,event_type,occurred_at,payload_hash,previous_hash,event_hash) VALUES(?,?,?,?,?,?)"
    )
    .bind(event_id)
    .bind("inquiry_received")
    .bind(&created_at)
    .bind(payload_hash)
    .bind(previous_hash)
    .bind(event_hash)
    .execute(&mut *tx).await;

    if let Err(err) = audit {
        error!(error=%err, "intake audit insert failed");
        return StatusCode::SERVICE_UNAVAILABLE.into_response();
    }

    if let Err(err) = tx.commit().await {
        error!(error=%err, "intake transaction commit failed");
        return StatusCode::SERVICE_UNAVAILABLE.into_response();
    }

    (
        StatusCode::ACCEPTED,
        Json(Accepted {
            status: "received",
            reference: inquiry_id.to_string(),
        }),
    )
        .into_response()
}

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    tracing_subscriber::fmt()
        .json()
        .with_env_filter(env::var("RUST_LOG").unwrap_or_else(|_| "info,tower_http=info".into()))
        .init();

    let origins = parse_origins(&required("DT_LICENSE_ALLOWED_ORIGINS")?)?;
    let key_bytes = BASE64.decode(required("DT_LICENSE_ENCRYPTION_KEY_B64")?)?;
    if key_bytes.len() != 32 {
        return Err("DT_LICENSE_ENCRYPTION_KEY_B64 must decode to exactly 32 bytes".into());
    }
    let key_version = match env::var("DT_LICENSE_KEY_VERSION") {
        Ok(value) => value.parse::<i64>()?,
        Err(env::VarError::NotPresent) => KEY_VERSION_DEFAULT,
        Err(err) => return Err(err.into()),
    };
    if key_version < 1 {
        return Err("DT_LICENSE_KEY_VERSION must be positive".into());
    }

    let database_url = env::var("DT_LICENSE_DATABASE_URL")
        .unwrap_or_else(|_| "sqlite://./data/dt-license-gateway.db".into());
    std::fs::create_dir_all("data")?;
    let options = SqliteConnectOptions::from_str(&database_url)?
        .create_if_missing(true)
        .busy_timeout(Duration::from_secs(5));
    let db = SqlitePoolOptions::new()
        .max_connections(1)
        .connect_with(options)
        .await?;
    initialize(&db).await?;

    let state = AppState {
        db,
        cipher: Arc::new(Aes256Gcm::new_from_slice(&key_bytes)?),
        key_version,
        limiter: Arc::new(GlobalLimiter::new(30.0, 0.5)),
    };

    let allowed = origins
        .iter()
        .map(|origin| origin.parse::<HeaderValue>())
        .collect::<Result<Vec<_>, _>>()?;
    let cors = CorsLayer::new()
        .allow_origin(AllowOrigin::list(allowed))
        .allow_methods([Method::POST, Method::GET])
        .allow_headers([header::CONTENT_TYPE])
        .max_age(Duration::from_secs(300));

    let app = Router::new()
        .route("/healthz", get(health))
        .route("/v1/inquiries", post(submit))
        .with_state(state)
        .layer(RequestBodyLimitLayer::new(MAX_BODY_BYTES))
        .layer(cors)
        .layer(SetResponseHeaderLayer::if_not_present(
            HeaderName::from_static("x-content-type-options"),
            HeaderValue::from_static("nosniff"),
        ))
        .layer(SetResponseHeaderLayer::if_not_present(
            header::CACHE_CONTROL,
            HeaderValue::from_static("no-store"),
        ))
        .layer(SetResponseHeaderLayer::if_not_present(
            HeaderName::from_static("referrer-policy"),
            HeaderValue::from_static("no-referrer"),
        ))
        .layer(SetResponseHeaderLayer::if_not_present(
            HeaderName::from_static("permissions-policy"),
            HeaderValue::from_static("camera=(), microphone=(), geolocation=()"),
        ))
        .layer(TraceLayer::new_for_http());

    let address: SocketAddr = env::var("DT_LICENSE_BIND")
        .unwrap_or_else(|_| "127.0.0.1:8790".into())
        .parse()?;
    let listener = tokio::net::TcpListener::bind(address).await?;
    info!(%address, "DT-License-Gateway intake listening");
    axum::serve(listener, app)
        .with_graceful_shutdown(async {
            let _ = tokio::signal::ctrl_c().await;
        })
        .await?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn sample() -> InquiryInput {
        InquiryInput {
            contact_name: "Alex Example".into(),
            email: "alex@example.com".into(),
            organization: Some("Example Group".into()),
            asset: "DyerGov".into(),
            engagement: "licensing".into(),
            intended_use: "Evaluate a controlled enterprise deployment.".into(),
            deployment: "on-premises".into(),
            region: Some("North America".into()),
            message: "Please provide information about licensing scope.".into(),
            consent: true,
            website: String::new(),
        }
    }

    #[test]
    fn accepts_valid_inquiry() {
        assert!(validate(&sample()).is_ok());
    }

    #[test]
    fn rejects_invalid_email_and_missing_consent() {
        let mut input = sample();
        input.email = "not-an-email".into();
        assert!(validate(&input).is_err());
        input.email = "alex@example.com".into();
        input.consent = false;
        assert!(validate(&input).is_err());
    }

    #[test]
    fn rejects_unknown_engagement_and_oversized_message() {
        let mut input = sample();
        input.engagement = "admin-access".into();
        assert!(validate(&input).is_err());
        input.engagement = "licensing".into();
        input.message = "x".repeat(4001);
        assert!(validate(&input).is_err());
    }

    #[test]
    fn accepts_only_exact_origins() {
        assert!(parse_origins("https://dyertech.github.io").is_ok());
        assert!(parse_origins("https://dyertech.github.io/path").is_err());
        assert!(parse_origins("*").is_err());
    }

    #[test]
    fn global_rate_limiter_enforces_burst() {
        let limiter = GlobalLimiter::new(2.0, 0.0);
        assert!(limiter.allow());
        assert!(limiter.allow());
        assert!(!limiter.allow());
    }

    async fn test_state() -> AppState {
        let db = SqlitePoolOptions::new()
            .max_connections(1)
            .connect("sqlite::memory:")
            .await
            .unwrap();
        initialize(&db).await.unwrap();
        AppState {
            db,
            cipher: Arc::new(Aes256Gcm::new_from_slice(&[7u8; 32]).unwrap()),
            key_version: 1,
            limiter: Arc::new(GlobalLimiter::new(20.0, 0.0)),
        }
    }

    #[tokio::test]
    async fn persists_encrypted_payload_and_audit_record() {
        let state = test_state().await;
        let response = submit(State(state.clone()), Json(sample()))
            .await
            .into_response();
        assert_eq!(response.status(), StatusCode::ACCEPTED);

        let (nonce, ciphertext): (Vec<u8>, Vec<u8>) =
            sqlx::query_as("SELECT nonce, ciphertext FROM sealed_inquiries LIMIT 1")
                .fetch_one(&state.db)
                .await
                .unwrap();

        assert_eq!(nonce.len(), 12);
        assert!(!ciphertext
            .windows(b"alex@example.com".len())
            .any(|w| w == b"alex@example.com"));
        let audit_count: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM intake_audit")
            .fetch_one(&state.db)
            .await
            .unwrap();
        assert_eq!(audit_count, 1);
    }

    #[tokio::test]
    async fn invalid_submission_is_not_persisted() {
        let state = test_state().await;
        let mut input = sample();
        input.consent = false;
        let response = submit(State(state.clone()), Json(input))
            .await
            .into_response();
        assert_eq!(response.status(), StatusCode::UNPROCESSABLE_ENTITY);
        let count: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM sealed_inquiries")
            .fetch_one(&state.db)
            .await
            .unwrap();
        assert_eq!(count, 0);
    }

    #[tokio::test]
    async fn audit_rows_reject_update_and_delete() {
        let state = test_state().await;
        let response = submit(State(state.clone()), Json(sample()))
            .await
            .into_response();
        assert_eq!(response.status(), StatusCode::ACCEPTED);
        let update = sqlx::query("UPDATE intake_audit SET event_type='tampered'")
            .execute(&state.db)
            .await;
        let delete = sqlx::query("DELETE FROM intake_audit")
            .execute(&state.db)
            .await;
        assert!(update.is_err());
        assert!(delete.is_err());
    }

    #[tokio::test]
    async fn honeypot_submission_is_not_persisted() {
        let state = test_state().await;
        let mut input = sample();
        input.website = "automated-spam".into();
        let response = submit(State(state.clone()), Json(input))
            .await
            .into_response();
        assert_eq!(response.status(), StatusCode::ACCEPTED);
        let count: i64 = sqlx::query_scalar("SELECT COUNT(*) FROM sealed_inquiries")
            .fetch_one(&state.db)
            .await
            .unwrap();
        assert_eq!(count, 0);
    }
}
