/* Dyer-Tech Original World Renderer
 * First-party WebGL2 + GLSL ES 3.00. No rendering framework or remote assets.
 * Copyright (c) 2026 Dyer-Tech. All rights reserved.
 */
"use strict";
const canvas=document.querySelector("[data-dyer-world]");
if(canvas){
  const stage=canvas.parentElement;
  const fallback=stage.querySelector("[data-world-fallback]");
  const reduced=matchMedia("(prefers-reduced-motion: reduce)");
  const coarse=matchMedia("(pointer: coarse)").matches;
  const gl=canvas.getContext("webgl2",{alpha:true,antialias:!coarse,depth:true,stencil:false,powerPreference:"high-performance"});
  if(!gl){if(fallback)fallback.textContent="3D VIEW UNAVAILABLE · EXPLORE THE SYSTEMS BELOW";canvas.hidden=true;}
  else{
    const vertex=`#version 300 es
    precision highp float;
    in vec3 aPosition; in vec3 aNormal;
    uniform mat4 uMVP; uniform mat4 uModel;
    out vec3 vNormal; out vec3 vWorld; out vec3 vLocal;
    void main(){vec4 w=uModel*vec4(aPosition,1.0);vWorld=w.xyz;vLocal=aPosition;vNormal=mat3(uModel)*aNormal;gl_Position=uMVP*vec4(aPosition,1.0);}`;
    const fragment=`#version 300 es
    precision highp float;
    in vec3 vNormal; in vec3 vWorld; in vec3 vLocal;
    uniform float uTime; uniform vec3 uLight; uniform vec3 uCamera; uniform float uAtmosphere;
    out vec4 outColor;
    float hash(vec3 p){p=fract(p*.3183099+.1);p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
    float noise(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.0-2.0*f);
      return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
      mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z);}
    float fbm(vec3 p){float v=0.0,a=.52;for(int i=0;i<5;i++){v+=a*noise(p);p*=2.03;a*=.49;}return v;}
    void main(){
      vec3 N=normalize(vNormal);vec3 V=normalize(uCamera-vWorld);float ndl=max(dot(N,normalize(uLight)),0.0);
      float n=fbm(vLocal*3.8+vec3(0.0,uTime*.018,0.0));float ridged=1.0-abs(2.0*fbm(vLocal*8.0)-1.0);
      float land=smoothstep(.43,.62,n+ridged*.13);
      vec3 deep=vec3(.008,.025,.065),ocean=vec3(.012,.105,.19),landA=vec3(.018,.16,.25),landB=vec3(.035,.34,.43);
      vec3 surface=mix(mix(deep,ocean,smoothstep(.1,.8,n)),mix(landA,landB,ridged),land);
      float lines=smoothstep(.965,1.0,abs(sin((vLocal.x+vLocal.y*.73)*58.0+fbm(vLocal*12.0)*4.0)));
      surface+=vec3(.015,.12,.19)*lines*.32;
      float cloud=smoothstep(.69,.82,fbm(vLocal*15.0+vec3(uTime*.012,0.,0.)));
      surface=mix(surface,vec3(.25,.55,.67),cloud*.13);
      float diffuse=.16+ndl*.92;float spec=pow(max(dot(reflect(-normalize(uLight),N),V),0.0),34.0);
      float rim=pow(1.0-max(dot(N,V),0.0),3.1);
      if(uAtmosphere>.5){float glow=pow(1.0-max(dot(N,V),0.0),2.2);vec3 c=vec3(.12,.55,.95)*glow+vec3(.05,.22,.48)*pow(glow,3.0);outColor=vec4(c,glow*.64);return;}
      vec3 color=surface*diffuse+vec3(.18,.66,.92)*spec*.55+vec3(.035,.31,.62)*rim*.88;
      float night=1.0-smoothstep(.02,.36,ndl);float city=smoothstep(.77,.91,fbm(vLocal*42.0+vec3(2.0)));
      color+=vec3(.06,.48,.78)*city*night*.55;
      outColor=vec4(color,1.0);
    }`;
    const starVertex=`#version 300 es
    precision highp float;in vec3 aPosition;in float aSize;uniform mat4 uVP;uniform float uTime;out float vTwinkle;
    void main(){gl_Position=uVP*vec4(aPosition,1.0);gl_PointSize=aSize*(.8+.2*sin(uTime*1.7+aPosition.x*19.));vTwinkle=.45+.55*sin(uTime*1.3+aPosition.z*27.);}`;
    const starFragment=`#version 300 es
    precision highp float;in float vTwinkle;out vec4 outColor;
    void main(){vec2 p=gl_PointCoord-.5;float d=length(p);float a=(1.0-smoothstep(.05,.5,d))*vTwinkle;outColor=vec4(.34,.72,1.0,a);}`;
    const orbitVertex=`#version 300 es
    precision highp float;in vec3 aPosition;uniform mat4 uMVP;out float vFade;
    void main(){gl_Position=uMVP*vec4(aPosition,1.0);vFade=1.0-smoothstep(1.35,1.8,length(aPosition));}`;
    const orbitFragment=`#version 300 es
    precision highp float;in float vFade;uniform float uAlpha;out vec4 outColor;
    void main(){outColor=vec4(.12,.62,.98,uAlpha*vFade);}`;
    function compile(type,source){const sh=gl.createShader(type);gl.shaderSource(sh,source);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS)){const e=gl.getShaderInfoLog(sh);gl.deleteShader(sh);throw Error(e);}return sh;}
    function program(v,f){const p=gl.createProgram();gl.attachShader(p,compile(gl.VERTEX_SHADER,v));gl.attachShader(p,compile(gl.FRAGMENT_SHADER,f));gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p));return p;}
    function sphere(lat=72,lon=112){const p=[],n=[],idx=[];for(let y=0;y<=lat;y++){const v=y/lat,phi=v*Math.PI;for(let x=0;x<=lon;x++){const u=x/lon,theta=u*Math.PI*2;const X=-Math.cos(theta)*Math.sin(phi),Y=Math.cos(phi),Z=Math.sin(theta)*Math.sin(phi);p.push(X,Y,Z);n.push(X,Y,Z);}}for(let y=0;y<lat;y++)for(let x=0;x<lon;x++){const a=y*(lon+1)+x,b=a+lon+1;idx.push(a,b,a+1,b,b+1,a+1);}return {p:new Float32Array(p),n:new Float32Array(n),i:new Uint16Array(idx)};}
    function mesh(data){const vao=gl.createVertexArray();gl.bindVertexArray(vao);const pb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,pb);gl.bufferData(gl.ARRAY_BUFFER,data.p,gl.STATIC_DRAW);let loc=gl.getAttribLocation(planetProgram,"aPosition");gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,3,gl.FLOAT,false,0,0);const nb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,nb);gl.bufferData(gl.ARRAY_BUFFER,data.n,gl.STATIC_DRAW);loc=gl.getAttribLocation(planetProgram,"aNormal");gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,3,gl.FLOAT,false,0,0);const ib=gl.createBuffer();gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,data.i,gl.STATIC_DRAW);gl.bindVertexArray(null);return {vao,count:data.i.length};}
    let planetProgram=null,starProgram=null,orbitProgram=null;try{planetProgram=program(vertex,fragment);starProgram=program(starVertex,starFragment);orbitProgram=program(orbitVertex,orbitFragment);}catch(error){console.error("Dyer-Tech shader compilation failed:",error);canvas.hidden=true;if(fallback){fallback.hidden=false;fallback.textContent="3D VIEW UNAVAILABLE · EXPLORE THE SYSTEMS BELOW";}}
    if(planetProgram&&starProgram&&orbitProgram){
    const planet=mesh(sphere());
    function orbitPoints(segments=240){const points=new Float32Array(segments*3);for(let i=0;i<segments;i++){const a=i/segments*Math.PI*2;points[i*3]=Math.cos(a);points[i*3+1]=Math.sin(a);points[i*3+2]=0;}return points;}
    const orbitVao=gl.createVertexArray();gl.bindVertexArray(orbitVao);const orbitBuffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,orbitBuffer);const orbitData=orbitPoints();gl.bufferData(gl.ARRAY_BUFFER,orbitData,gl.STATIC_DRAW);let orbitLoc=gl.getAttribLocation(orbitProgram,"aPosition");gl.enableVertexAttribArray(orbitLoc);gl.vertexAttribPointer(orbitLoc,3,gl.FLOAT,false,0,0);gl.bindVertexArray(null);
    const satelliteData=new Float32Array(5*4);const satelliteVao=gl.createVertexArray();gl.bindVertexArray(satelliteVao);const satelliteBuffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,satelliteBuffer);gl.bufferData(gl.ARRAY_BUFFER,satelliteData,gl.DYNAMIC_DRAW);let satelliteLoc=gl.getAttribLocation(starProgram,"aPosition");gl.enableVertexAttribArray(satelliteLoc);gl.vertexAttribPointer(satelliteLoc,3,gl.FLOAT,false,16,0);satelliteLoc=gl.getAttribLocation(starProgram,"aSize");gl.enableVertexAttribArray(satelliteLoc);gl.vertexAttribPointer(satelliteLoc,1,gl.FLOAT,false,16,12);gl.bindVertexArray(null);
    const starData=new Float32Array(900*4);let seed=0xD1E7EC;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
    for(let i=0;i<900;i++){const k=i*4;starData[k]=(rand()-.5)*34;starData[k+1]=(rand()-.5)*22;starData[k+2]=-3-rand()*25;starData[k+3]=1+rand()*2.4;}
    const starVao=gl.createVertexArray();gl.bindVertexArray(starVao);const sb=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,sb);gl.bufferData(gl.ARRAY_BUFFER,starData,gl.STATIC_DRAW);
    let loc=gl.getAttribLocation(starProgram,"aPosition");gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,3,gl.FLOAT,false,16,0);loc=gl.getAttribLocation(starProgram,"aSize");gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,1,gl.FLOAT,false,16,12);gl.bindVertexArray(null);
    const ident=()=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
    function multiply(a,b){const o=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)o[c*4+r]=a[r]*b[c*4]+a[4+r]*b[c*4+1]+a[8+r]*b[c*4+2]+a[12+r]*b[c*4+3];return o;}
    function perspective(fovy,aspect,near,far){const f=1/Math.tan(fovy/2),nf=1/(near-far);return new Float32Array([f/aspect,0,0,0,0,f,0,0,0,0,(far+near)*nf,-1,0,0,2*far*near*nf,0]);}
    function translate(z){const m=ident();m[14]=z;return m;}
    function scale(x,y,z){return new Float32Array([x,0,0,0,0,y,0,0,0,0,z,0,0,0,0,1]);}
    function rotateY(a){const c=Math.cos(a),s=Math.sin(a);return new Float32Array([c,0,-s,0,0,1,0,0,s,0,c,0,0,0,0,1]);}
    function rotateX(a){const c=Math.cos(a),s=Math.sin(a);return new Float32Array([1,0,0,0,0,c,s,0,0,-s,c,0,0,0,0,1]);}
    let drag=false,lastX=0,lastY=0,lastPinch=0,rotX=-.12,rotY=.18,zoom=4.15,frame=0,lastTime=0,elapsed=0,contextLost=false;
    const activePointers=new Map();
    const pinchDistance=()=>{const pts=[...activePointers.values()];if(pts.length<2)return 0;return Math.hypot(pts[0].x-pts[1].x,pts[0].y-pts[1].y);};
    canvas.addEventListener("pointerdown",e=>{activePointers.set(e.pointerId,{x:e.clientX,y:e.clientY});canvas.setPointerCapture(e.pointerId);if(activePointers.size===1){drag=true;lastX=e.clientX;lastY=e.clientY;}else if(activePointers.size===2){drag=false;lastPinch=pinchDistance();}});
    canvas.addEventListener("pointermove",e=>{if(!activePointers.has(e.pointerId))return;const previous=activePointers.get(e.pointerId);activePointers.set(e.pointerId,{x:e.clientX,y:e.clientY});if(activePointers.size>=2){const distance=pinchDistance();if(lastPinch>0)zoom=Math.max(3.1,Math.min(6.2,zoom-(distance-lastPinch)*.009));lastPinch=distance;return;}if(!drag)return;rotY+=(e.clientX-previous.x)*.006;rotX=Math.max(-1.05,Math.min(1.05,rotX+(e.clientY-previous.y)*.004));lastX=e.clientX;lastY=e.clientY;});
    const stopPointer=e=>{activePointers.delete(e.pointerId);if(activePointers.size===1){const remaining=[...activePointers.values()][0];lastX=remaining.x;lastY=remaining.y;drag=true;}else{drag=false;lastPinch=0;}};
    canvas.addEventListener("pointerup",stopPointer);canvas.addEventListener("pointercancel",stopPointer);canvas.addEventListener("lostpointercapture",stopPointer);
    canvas.addEventListener("wheel",e=>{e.preventDefault();zoom=Math.max(3.1,Math.min(6.2,zoom+Math.sign(e.deltaY)*.22));},{passive:false});
    if(canvas.hasAttribute("data-world-interactive"))canvas.addEventListener("keydown",e=>{const step=.12;if(e.key==="ArrowLeft"){rotY-=step;e.preventDefault();}else if(e.key==="ArrowRight"){rotY+=step;e.preventDefault();}else if(e.key==="ArrowUp"){rotX=Math.max(-1.05,rotX-step);e.preventDefault();}else if(e.key==="ArrowDown"){rotX=Math.min(1.05,rotX+step);e.preventDefault();}else if(e.key==="+"||e.key==="="){zoom=Math.max(3.1,zoom-.2);e.preventDefault();}else if(e.key==="-"){zoom=Math.min(6.2,zoom+.2);e.preventDefault();}});
    const resize=()=>{const rect=stage.getBoundingClientRect(),dpr=Math.min(devicePixelRatio||1,coarse?1.35:1.8);const w=Math.max(1,Math.floor(rect.width*dpr)),h=Math.max(1,Math.floor(rect.height*dpr));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}};
    const ro=new ResizeObserver(resize);ro.observe(stage);resize();
    gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
    function draw(t){if(contextLost)return;frame=requestAnimationFrame(draw);if(document.hidden)return;const dt=Math.min(.05,(t-lastTime)/1000||0);lastTime=t;if(!reduced.matches)elapsed+=dt;resize();gl.viewport(0,0,canvas.width,canvas.height);gl.clearColor(.012,.025,.052,0);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
      const aspect=canvas.width/canvas.height,proj=perspective(.78,aspect,.1,80),view=translate(-zoom),vp=multiply(proj,view);
      gl.useProgram(starProgram);gl.uniformMatrix4fv(gl.getUniformLocation(starProgram,"uVP"),false,vp);gl.uniform1f(gl.getUniformLocation(starProgram,"uTime"),elapsed);gl.bindVertexArray(starVao);gl.drawArrays(gl.POINTS,0,900);
      const auto=reduced.matches?0:elapsed*.075;const model=multiply(rotateY(rotY+auto),rotateX(rotX));const mvp=multiply(vp,model);
      gl.enable(gl.BLEND);gl.depthMask(false);gl.useProgram(orbitProgram);
      const ringTransforms=[
        multiply(rotateX(.92),scale(1.62,1.02,1)),
        multiply(rotateY(.78),multiply(rotateX(1.28),scale(1.82,1.18,1))),
        multiply(rotateY(-.52),multiply(rotateX(.48),scale(1.38,1.38,1)))
      ];
      gl.bindVertexArray(orbitVao);
      ringTransforms.forEach((ring,index)=>{gl.uniformMatrix4fv(gl.getUniformLocation(orbitProgram,"uMVP"),false,multiply(vp,multiply(model,ring)));gl.uniform1f(gl.getUniformLocation(orbitProgram,"uAlpha"),.18+index*.035);gl.drawArrays(gl.LINE_LOOP,0,orbitData.length/3);});
      gl.depthMask(true);
      gl.useProgram(planetProgram);gl.uniformMatrix4fv(gl.getUniformLocation(planetProgram,"uMVP"),false,mvp);gl.uniformMatrix4fv(gl.getUniformLocation(planetProgram,"uModel"),false,model);gl.uniform1f(gl.getUniformLocation(planetProgram,"uTime"),elapsed);gl.uniform3f(gl.getUniformLocation(planetProgram,"uLight"),-.55,.42,.72);gl.uniform3f(gl.getUniformLocation(planetProgram,"uCamera"),0,0,zoom);gl.uniform1f(gl.getUniformLocation(planetProgram,"uAtmosphere"),0);
      gl.bindVertexArray(planet.vao);gl.disable(gl.BLEND);gl.drawElements(gl.TRIANGLES,planet.count,gl.UNSIGNED_SHORT,0);
      for(let i=0;i<5;i++){const a=elapsed*(.19+i*.018)+i*1.2566,k=i*4;satelliteData[k]=Math.cos(a)*(1.58+i*.035);satelliteData[k+1]=Math.sin(a)*(.98+i*.025);satelliteData[k+2]=Math.sin(a*1.7)*.24;satelliteData[k+3]=3.2+(i%2)*1.8;}
      gl.bindBuffer(gl.ARRAY_BUFFER,satelliteBuffer);gl.bufferSubData(gl.ARRAY_BUFFER,0,satelliteData);gl.useProgram(starProgram);gl.uniformMatrix4fv(gl.getUniformLocation(starProgram,"uVP"),false,multiply(vp,model));gl.uniform1f(gl.getUniformLocation(starProgram,"uTime"),elapsed);gl.enable(gl.BLEND);gl.depthMask(false);gl.bindVertexArray(satelliteVao);gl.drawArrays(gl.POINTS,0,5);
      gl.enable(gl.BLEND);gl.depthMask(false);gl.uniformMatrix4fv(gl.getUniformLocation(planetProgram,"uMVP"),false,multiply(vp,multiply(model,new Float32Array([1.045,0,0,0,0,1.045,0,0,0,0,1.045,0,0,0,0,1]))));gl.uniform1f(gl.getUniformLocation(planetProgram,"uAtmosphere"),1);gl.drawElements(gl.TRIANGLES,planet.count,gl.UNSIGNED_SHORT,0);gl.depthMask(true);gl.bindVertexArray(null);
      if(fallback)fallback.hidden=true;
    }
    canvas.addEventListener("webglcontextlost",e=>{e.preventDefault();contextLost=true;cancelAnimationFrame(frame);if(fallback){fallback.hidden=false;fallback.textContent="3D VIEW PAUSED · CONTEXT LOST";}});
    canvas.addEventListener("webglcontextrestored",()=>{location.reload();});
    document.addEventListener("visibilitychange",()=>{if(!document.hidden&&!contextLost){lastTime=0;}});
    try{draw(0);}catch(error){console.error("Dyer-Tech renderer initialization failed:",error);canvas.hidden=true;if(fallback){fallback.hidden=false;fallback.textContent="3D VIEW UNAVAILABLE · EXPLORE THE SYSTEMS BELOW";}}
    }
  }
}
