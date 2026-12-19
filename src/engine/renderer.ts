import * as T from 'three';

/* ---------- pixel renderer ---------- */
export const view = (canvas) => {
  const r = new T.WebGLRenderer({ canvas, antialias: false });
  r.setPixelRatio(1);
  r.shadowMap.enabled = true;
  r.shadowMap.type = T.BasicShadowMap;
  r.shadowMap.autoUpdate = false;
  const rt = new T.WebGLRenderTarget(384, 216, {
    minFilter: T.NearestFilter,
    magFilter: T.NearestFilter,
  });
  const post = new T.ShaderMaterial({
    uniforms: {
      t: { value: rt.texture },
      lv: { value: 8 },
      dz: { value: 0.55 },
      lift: { value: new T.Vector3(0, 0, 0) },
      sat: { value: 1 },
    },
    depthTest: false,
    depthWrite: false,
    vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:
      'varying vec2 u;uniform sampler2D t;uniform float lv,dz,sat;uniform vec3 lift;float b2(vec2 a){a=floor(a);return fract(dot(a,vec2(.5,a.y*.75)));}float b4(vec2 a){return b2(.5*a)*.25+b2(a);}void main(){vec3 c=texture2D(t,u).rgb;float l=dot(c,vec3(.299,.587,.114));c=mix(vec3(l),c,sat)+lift*(1.-c);float d=(b4(gl_FragCoord.xy)-.5)*dz;c=floor(c*lv+d+.5)/lv;vec2 v=u-.5;c*=1.-dot(v,v)*.55;gl_FragColor=vec4(c,1.);}',
  });
  const q = new T.Mesh(new T.PlaneGeometry(2, 2), post);
  q.frustumCulled = false;
  const ps = new T.Scene();
  ps.add(q);
  const pc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  return {
    r,
    rt,
    post,
    size(w) {
      const h = Math.round((w * 9) / 16);
      r.setSize(w, h, false);
      rt.setSize(w, h);
    },
    draw(scene, cam) {
      r.setRenderTarget(rt);
      r.render(scene, cam);
      r.setRenderTarget(null);
      r.render(ps, pc);
    },
  };
};
