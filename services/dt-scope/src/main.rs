use axum::{extract::State, http::{header, HeaderMap, StatusCode}, response::IntoResponse, routing::{get, post}, Json, Router};
use chrono::{Duration, Utc};
use serde::{Deserialize, Serialize};
use sha2::{Digest, Sha256};
use sqlx::{sqlite::{SqliteConnectOptions, SqlitePoolOptions}, SqlitePool};
use std::{env, net::SocketAddr, str::FromStr, sync::Arc, time::Duration as StdDuration};
use subtle::ConstantTimeEq;
use tower_http::{cors::{AllowOrigin, CorsLayer}, limit::RequestBodyLimitLayer, trace::TraceLayer};
use tracing::{error, info};
use url::Url;
use uuid::Uuid;

#[derive(Clone)]
struct AppState {
    db: SqlitePool,
    allowed_origins: Arc<Vec<String>>,
    admin_token_hash: Arc<Vec<u8>>,
}

#[derive(Debug, Deserialize)]
#[serde(deny_unknown_fields)]
struct EventBatch { events: Vec<ClientEvent> }

#[derive(Debug, Deserialize)]
#[serde(deny_unknown_fields)]
struct ClientEvent {
    event_id: Uuid,
    visitor_id: Uuid,
    session_id: Uuid,
    kind: String,
    path: String,
    referrer: Option<String>,
    engagement_ms: Option<u64>,
}

#[derive(Debug, Serialize)]
struct IngestResult { accepted: usize }

#[derive(Debug, Serialize)]
struct Health { status: &'static str, service: &'static str, database: &'static str }

#[derive(Debug, Serialize)]
struct Summary {
    since: String,
    page_views: i64,
    sessions: i64,
    visitors: i64,
    events: i64,
    top_pages: Vec<PageCount>,
}

#[derive(Debug, Serialize, sqlx::FromRow)]
struct PageCount { path: String, views: i64 }

fn required(name: &str) -> Result<String, std::io::Error> {
    env::var(name).map_err(|_| std::io::Error::new(std::io::ErrorKind::NotFound, format!("Required environment variable {name} is not set")))
}

fn parse_origins(raw: &str) -> Result<Vec<String>, std::io::Error> {
    let invalid = |message: String| std::io::Error::new(std::io::ErrorKind::InvalidInput, message);
    let values: Vec<String> = raw.split(',').map(str::trim).filter(|s| !s.is_empty()).map(str::to_owned).collect();
    if values.is_empty() { return Err(invalid("DT_SCOPE_ALLOWED_ORIGINS must contain at least one exact origin".into())); }
    for value in &values {
        let parsed = Url::parse(value).map_err(|_| invalid(format!("Invalid allowed origin: {value}")))?;
        if !matches!(parsed.scheme(), "https" | "http") || parsed.origin().ascii_serialization() != *value || parsed.path() != "/" {
            return Err(invalid(format!("Origin must be scheme + host + optional port only: {value}")));
        }
    }
    Ok(values)
}

fn valid_path(path: &str) -> bool {
    path.len() <= 512 && path.starts_with('/') && !path.starts_with("//")
        && !path.contains('\0') && !path.contains('\r') && !path.contains('\n')
        && !path.contains('?') && !path.contains('#')
}

fn safe_referrer(value: &Option<String>) -> Option<String> {
    let raw = value.as_ref()?;
    let parsed = Url::parse(raw).ok()?;
    if !matches!(parsed.scheme(), "https" | "http") { return None; }
    parsed.host_str().map(|host| host.to_ascii_lowercase())
}

async fn initialize(db: &SqlitePool) -> Result<(), sqlx::Error> {
    sqlx::query("PRAGMA journal_mode=WAL").execute(db).await?;
    sqlx::query("PRAGMA foreign_keys=ON").execute(db).await?;
    sqlx::query("CREATE TABLE IF NOT EXISTS events (
        event_id TEXT PRIMARY KEY,
        visitor_id TEXT NOT NULL,
        session_id TEXT NOT NULL,
        kind TEXT NOT NULL CHECK(kind IN ('page_view','session_start','session_heartbeat','outbound_click')),
        path TEXT NOT NULL,
        referrer_host TEXT,
        engagement_ms INTEGER NOT NULL DEFAULT 0 CHECK(engagement_ms BETWEEN 0 AND 1800000),
        received_at TEXT NOT NULL
    )").execute(db).await?;
    sqlx::query("CREATE INDEX IF NOT EXISTS idx_events_received ON events(received_at)").execute(db).await?;
    sqlx::query("CREATE INDEX IF NOT EXISTS idx_events_kind_time ON events(kind, received_at)").execute(db).await?;
    sqlx::query("CREATE INDEX IF NOT EXISTS idx_events_visitor ON events(visitor_id, received_at)").execute(db).await?;
    Ok(())
}

async fn health(State(state): State<AppState>) -> impl IntoResponse {
    match sqlx::query("SELECT 1").execute(&state.db).await {
        Ok(_) => (StatusCode::OK, Json(Health { status: "ok", service: "dt-scope", database: "ok" })).into_response(),
        Err(_) => (StatusCode::SERVICE_UNAVAILABLE, Json(Health { status: "degraded", service: "dt-scope", database: "unavailable" })).into_response(),
    }
}

async fn ingest(State(state): State<AppState>, headers: HeaderMap, Json(batch): Json<EventBatch>) -> impl IntoResponse {
    if batch.events.is_empty() || batch.events.len() > 50 {
        return (StatusCode::BAD_REQUEST, "Batch must contain between 1 and 50 events").into_response();
    }
    let origin = match headers.get(header::ORIGIN).and_then(|v| v.to_str().ok()) {
        Some(value) if state.allowed_origins.iter().any(|allowed| allowed == value) => value,
        _ => return (StatusCode::FORBIDDEN, "Origin not allowed").into_response(),
    };
    let _ = origin;
    let mut tx = match state.db.begin().await {
        Ok(tx) => tx,
        Err(err) => { error!(error=%err, "database transaction start failed"); return StatusCode::SERVICE_UNAVAILABLE.into_response(); }
    };
    let received = Utc::now().to_rfc3339();
    let mut accepted = 0usize;
    for event in batch.events {
        if !matches!(event.kind.as_str(), "page_view" | "session_start" | "session_heartbeat" | "outbound_click") || !valid_path(&event.path) {
            return (StatusCode::BAD_REQUEST, "Invalid event kind or path").into_response();
        }
        let engagement = event.engagement_ms.unwrap_or(0).min(1_800_000) as i64;
        let referrer = safe_referrer(&event.referrer);
        let result = sqlx::query("INSERT OR IGNORE INTO events(event_id,visitor_id,session_id,kind,path,referrer_host,engagement_ms,received_at) VALUES(?,?,?,?,?,?,?,?)")
            .bind(event.event_id.to_string()).bind(event.visitor_id.to_string()).bind(event.session_id.to_string())
            .bind(event.kind).bind(event.path).bind(referrer).bind(engagement).bind(&received)
            .execute(&mut *tx).await;
        match result {
            Ok(done) => accepted += done.rows_affected() as usize,
            Err(err) => { error!(error=%err, "event insert failed"); return StatusCode::SERVICE_UNAVAILABLE.into_response(); }
        }
    }
    if let Err(err) = tx.commit().await { error!(error=%err, "event transaction commit failed"); return StatusCode::SERVICE_UNAVAILABLE.into_response(); }
    (StatusCode::ACCEPTED, Json(IngestResult { accepted })).into_response()
}

fn authorized(headers: &HeaderMap, expected_hash: &[u8]) -> bool {
    let Some(value) = headers.get(header::AUTHORIZATION).and_then(|v| v.to_str().ok()) else { return false; };
    let Some(token) = value.strip_prefix("Bearer ") else { return false; };
    let actual = Sha256::digest(token.as_bytes());
    (&actual[..]).ct_eq(expected_hash).into()
}

async fn summary(State(state): State<AppState>, headers: HeaderMap) -> impl IntoResponse {
    if !authorized(&headers, &state.admin_token_hash) { return StatusCode::UNAUTHORIZED.into_response(); }
    let since = (Utc::now() - Duration::hours(24)).to_rfc3339();
    let metrics = sqlx::query_as::<_, (i64, i64, i64, i64)>(
        "SELECT
          (SELECT COUNT(*) FROM events WHERE kind='page_view' AND received_at >= ?),
          (SELECT COUNT(DISTINCT session_id) FROM events WHERE kind='session_start' AND received_at >= ?),
          (SELECT COUNT(DISTINCT visitor_id) FROM events WHERE received_at >= ?),
          (SELECT COUNT(*) FROM events WHERE received_at >= ?)"
    ).bind(&since).bind(&since).bind(&since).bind(&since).fetch_one(&state.db).await;
    let (page_views, sessions, visitors, events) = match metrics {
        Ok(values) => values,
        Err(err) => { error!(error=%err, "analytics summary query failed"); return StatusCode::SERVICE_UNAVAILABLE.into_response(); }
    };
    let top_pages = match sqlx::query_as::<_, PageCount>("SELECT path, COUNT(*) AS views FROM events WHERE kind='page_view' AND received_at >= ? GROUP BY path ORDER BY views DESC LIMIT 10")
        .bind(&since).fetch_all(&state.db).await {
        Ok(rows) => rows,
        Err(err) => { error!(error=%err, "top pages query failed"); return StatusCode::SERVICE_UNAVAILABLE.into_response(); }
    };
    (StatusCode::OK, Json(Summary { since, page_views, sessions, visitors, events, top_pages })).into_response()
}

async fn prune(db: &SqlitePool, days: i64) -> Result<u64, sqlx::Error> {
    let cutoff = (Utc::now() - Duration::days(days)).to_rfc3339();
    let result = sqlx::query("DELETE FROM events WHERE received_at < ?").bind(cutoff).execute(db).await?;
    Ok(result.rows_affected())
}

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    tracing_subscriber::fmt().json().with_env_filter(env::var("RUST_LOG").unwrap_or_else(|_| "info,tower_http=info".into())).init();
    let database_url = required("DT_SCOPE_DATABASE_URL")?;
    let origins = parse_origins(&required("DT_SCOPE_ALLOWED_ORIGINS")?)?;
    let admin_token = required("DT_SCOPE_ADMIN_TOKEN")?;
    if admin_token.len() < 32 { return Err("DT_SCOPE_ADMIN_TOKEN must contain at least 32 characters".into()); }
    let retention_days = env::var("DT_SCOPE_RETENTION_DAYS").ok().and_then(|v| v.parse().ok()).unwrap_or(90_i64).clamp(7, 730);
    let options = SqliteConnectOptions::from_str(&database_url)?.create_if_missing(true).busy_timeout(StdDuration::from_secs(5));
    let db = SqlitePoolOptions::new().max_connections(8).connect_with(options).await?;
    initialize(&db).await?;
    let removed = prune(&db, retention_days).await?;
    info!(removed, retention_days, "retention sweep completed");
    let state = AppState { db, allowed_origins: Arc::new(origins.clone()), admin_token_hash: Arc::new(Sha256::digest(admin_token.as_bytes()).to_vec()) };
    let cors = CorsLayer::new().allow_origin(AllowOrigin::list(origins.iter().map(|v| v.parse().expect("validated origin"))))
        .allow_methods([http::Method::POST, http::Method::GET]).allow_headers([header::CONTENT_TYPE, header::AUTHORIZATION]).max_age(StdDuration::from_secs(600));
    let app = Router::new().route("/healthz", get(health)).route("/v1/events", post(ingest))
        .route("/v1/admin/summary", get(summary)).with_state(state)
        .layer(RequestBodyLimitLayer::new(64 * 1024)).layer(cors).layer(TraceLayer::new_for_http());
    let address: SocketAddr = env::var("DT_SCOPE_BIND").unwrap_or_else(|_| "127.0.0.1:8787".into()).parse()?;
    let listener = tokio::net::TcpListener::bind(address).await?;
    info!(%address, "DT-SCOPE collector listening");
    axum::serve(listener, app).with_graceful_shutdown(async { let _ = tokio::signal::ctrl_c().await; }).await?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn rejects_paths_with_query_or_external_prefix() {
        assert!(valid_path("/"));
        assert!(valid_path("/portfolio"));
        assert!(!valid_path("//evil.example/path"));
        assert!(!valid_path("/?token=secret"));
        assert!(!valid_path("/x\nheader"));
    }
    #[test]
    fn strips_referrer_to_host_only() {
        assert_eq!(safe_referrer(&Some("https://example.org/private/path?q=secret".into())).as_deref(), Some("example.org"));
        assert_eq!(safe_referrer(&Some("javascript:alert(1)".into())), None);
    }
    #[test]
    fn requires_exact_http_origin() {
        assert!(parse_origins("https://dyertech.github.io").is_ok());
        assert!(parse_origins("https://dyertech.github.io/path").is_err());
        assert!(parse_origins("*").is_err());
    }
}
