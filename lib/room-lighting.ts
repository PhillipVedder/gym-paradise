import {
  Color3,
  MaterialPluginBase,
  PBRMaterial,
  Texture,
  type TransformNode,
  type Scene,
  type UniformBuffer,
  type AbstractEngine,
  type SubMesh,
} from '@babylonjs/core';
import {
  lightingGrid,
  WHITE_LIGHTS,
  type GymDesign,
  type RoomSize,
} from './gym-design.ts';

// The fixture grid can contain 144 bays. Evaluate the nearest emitter and
// its broad penumbra analytically, without spawning a light per segment.
// The specular ray intersects the same ceiling plane as the actual fixtures.
const illumination = `
vec2 roomHalf = gpBounds.xy;
vec2 bay = gpBay.xy;
vec2 local = mod(vPositionW.xz + roomHalf, bay) - bay * 0.5;
vec2 edge = max(roomHalf - abs(vPositionW.xz),vec2(0.0));
float wallDist = min(edge.x,edge.y);
float border = exp(-wallDist * 2.2);
vec2 lamp = gpBay.zw;
vec2 dLamp = abs(local) - lamp;
float arc = dot(local/bay,local/bay);
float down = exp(-arc * 4.0);
float under = exp(-dot(dLamp,dLamp)*0.21);
vec3 tint=gpAccent.rgb*gpAccent.a;
vec3 soft=gpWhite.rgb*gpWhite.a;
float energy=gpBounds.w;
float finish=gpSurface.x;
if(finish<1.5) {
  float concrete = finish;
  float facing = clamp(viewDirectionW.y,0.05,1.0);
  vec2 ray=vPositionW.xz - viewDirectionW.xz * (gpBounds.z/facing);
  ray += normalW.xz * mix(0.63,1.9,concrete);
  vec2 limit=roomHalf-abs(ray);
  vec2 hit=abs(mod(ray+roomHalf,bay)-0.5*bay)-lamp;
  float softness = mix(1.05,0.32,concrete)+(1.0-facing)*0.45;
  float frame = length(max(hit,vec2(0.0)))+max(-max(hit.x,hit.y),0.0);
  float panel = length(max(hit,vec2(0.0)));
  float glint = exp(-mix(frame,panel,step(1.5,gpSurface.y))/softness);
  glint*=smoothstep(-0.8,0.8,min(limit.x,limit.y));
  float sheen=mix(.022,.084,concrete)*(1.3-facing);

  vec3 bounce = mix(tint,soft,0.55+0.45*step(1.5,gpSurface.y));
  finalColor.rgb *= (0.63 + down*.62 + under*.2) * (1.0-0.45*exp(-wallDist*5.0));
  finalColor.rgb += energy * (tint*(.14*border + .029*under) + soft*down*.015 + bounce*glint*sheen);
  if(gpSurface.z>0.5) {
    vec2 tile=(vPositionW.xz+roomHalf)/mix(1.0,2.5,concrete);
    vec2 seam=abs(fract(tile+0.5)-0.5);
    vec2 aa=max(vec2(0.0001),fwidth(tile));
    vec2 coverage=(1.0-smoothstep(vec2(0.),vec2(.003)+aa,seam))*min(vec2(1.),vec2(.008)/aa);
    finalColor.rgb*=1.0-0.53*max(coverage.x,coverage.y);
    finalColor.rgb*=.976+.048*fract(dot(floor(tile),vec2(.23,.47)));
  }
} else if(finish<2.5) {
  finalColor.rgb*=.8+.57*down+.2*under;
  finalColor.rgb+=energy*tint*(.024*under+.07*border);
} else {

  float f=length(max(dLamp,vec2(0.0)))+max(-max(dLamp.x,dLamp.y),0.0);
  vec2 inner=abs(local)-lamp+vec2(.46);
  float innerLine=length(max(inner,vec2(0.0)))+max(-max(inner.x,inner.y),0.0);
  float strip = length(vec2(abs(abs(local.x)-.18),max(dLamp.y,0.)));
  float panel=length(max(dLamp,vec2(0.0)));
  vec3 response=gpSurface.y<.5 ? tint*exp(-innerLine*1.5)+soft*exp(-f*1.7)*.45 :
     (gpSurface.y<1.5 ? mix(tint,soft,.42)*exp(-strip*1.1) : soft*exp(-panel*1.2)*.42);
  finalColor.rgb += energy*(response*.23+tint*border*.09)*(.9+normalW.x*.5);
}
`;
// Give the powder coat, chrome and vinyl distinct reflections of the same
// overhead fixtures. Reflect the camera ray around the world space normal,
// then sample the nearest bay on the ceiling plane.
const highlights = `
vec3 ray=reflect(-viewDirectionW,normalW);
vec2 bounds=gpBounds.xy;
vec2 bay=gpBay.xy;
vec2 uv=vPositionW.xz + ray.xz*(gpBounds.z-vPositionW.y)/max(ray.y,.065);
vec2 roomEdge=bounds-abs(uv);
float ceiling=smoothstep(0.,.25,ray.y)*smoothstep(-.3,.3,min(roomEdge.x,roomEdge.y));
vec2 p=abs(mod(uv+bounds,bay)-.5*bay);
vec2 d=p-gpBay.zw;
float frameDist=abs(max(d.x,d.y));
float perimeter=exp(-frameDist*3.);
float inner=exp(-abs(max(d.x,d.y)+.46)*2.75);
float line=exp(-abs(p.x-.18)*3.6)*smoothstep(-.2,.25,-d.y);
float panel=exp(-length(max(d,vec2(0.)))*2.6);
float glint=gpSurface.y<.5?perimeter:(gpSurface.y<1.5?line:panel);
float coloured=gpSurface.y<.5?inner:(gpSurface.y<1.5?line*.8:0.);
float facing = clamp(dot(normalW,viewDirectionW),0.,1.);
float edge=(1.-facing)*(1.-facing);
float steel = gpSurface.w;
float sky=clamp(.48+.52*normalW.y,0.,1.);
vec3 tint=gpAccent.rgb*gpAccent.a;
float strength=gpBounds.w;
finalColor.rgb*=.54+.47*sky;
finalColor.rgb+=strength*((gpWhite.rgb*glint*.19+tint*coloured*.34)*ceiling*(.23+steel+edge*.42)
+tint*(.007+.036*steel+.046*edge)*sky);
`;
const PARAMETERS = ['gpBounds', 'gpBay', 'gpAccent', 'gpWhite', 'gpSurface'];
const PARAMETER_DECLARATIONS = PARAMETERS.map(
  (name) => `uniform vec4 ${name};`,
).join('\n');
export class RoomLight extends MaterialPluginBase {
  private data: number[][] = [];
  private readonly machine: boolean;
  constructor(material: PBRMaterial, machine = false) {
    super(material, 'Room light', 120, {}, true, true);
    this.machine = machine;
  }
  getClassName() {
    return 'RoomLight';
  }
  configure(
    r: RoomSize,
    d: GymDesign,
    finish: 'rubber' | 'concrete' | 'turf' | 'roof' | 'machine',
    metal = 0,
  ) {
    const g = lightingGrid(r, d.fixtures);
    const col = (hex: string) =>
      Color3.FromHexString(hex).toLinearSpace().asArray();
    this.data = [
      [r.width / 2, r.depth / 2, g.y, d.brightness],
      [g.dx, g.dz, g.width / 2, g.length / 2],
      [...col(d.lightColor), d.accentPower],
      [...col(WHITE_LIGHTS[d.whiteLight]), 1],
      [
        ['rubber', 'concrete', 'turf', 'roof'].indexOf(finish),
        ['frames', 'strips', 'panels'].indexOf(d.fixtures),
        +d.floorGrid,
        metal,
      ],
    ];
  }
  getUniforms() {
    return { externalUniforms: PARAMETERS };
  }
  bindForSubMesh(
    _buffer: UniformBuffer,
    _scene: Scene,
    _engine: AbstractEngine,
    subMesh: SubMesh,
  ) {
    const effect = subMesh.effect;
    if (!effect) return;
    PARAMETERS.forEach((name, i) => {
      const [x, y, z, w] = this.data[i];
      effect.setFloat4(name, x, y, z, w);
    });
  }
  getCustomCode(stage: string) {
    if (stage !== 'fragment') return null;
    return {
      CUSTOM_FRAGMENT_DEFINITIONS: PARAMETER_DECLARATIONS,
      CUSTOM_FRAGMENT_BEFORE_FOG: this.machine ? highlights : illumination,
    };
  }
}

// Attach only to actual placements. Product previews keep their studio lighting.
export function equipmentLighting() {
  const cache = new WeakMap<PBRMaterial, RoomLight>();
  return (machines: Iterable<TransformNode>, room: RoomSize, d: GymDesign) => {
    const finishes = new Set<PBRMaterial>();
    for (const node of machines)
      for (const mesh of node.getChildMeshes()) {
        const mat = mesh.material;
        if (mat instanceof PBRMaterial) finishes.add(mat);
      }
    for (const mat of finishes) {
      let plugin = cache.get(mat);
      if (!plugin) {
        plugin = new RoomLight(mat, true);
        cache.set(mat, plugin);
      }
      plugin.configure(room, d, 'machine', mat.metallic ?? 0);
    }
  };
}

// Keep each map at its physical scale on both narrow and warehouse-size floors.
export function surface(
  scene: Scene,
  name: string,
  albedo: string,
  normal: string,
  roughness: number,
  metal: number,
  repeat: number,
  arm?: string,
) {
  const mat = new PBRMaterial(name, scene);
  mat.metallic = metal;
  mat.roughness = roughness;
  const load = (path: string, gamma = false) => {
    const t = new Texture(
      '/finishes/' + path,
      scene,
      false,
      true,
      Texture.TRILINEAR_SAMPLINGMODE,
    );
    t.wrapU = t.wrapV = Texture.WRAP_ADDRESSMODE;
    t.anisotropicFilteringLevel = 8;
    t.gammaSpace = gamma;
    return t;
  };
  mat.albedoTexture = load(albedo, true);
  mat.bumpTexture = load(normal);
  mat.bumpTexture.level = 0.59;
  if (arm) {
    mat.metallicTexture = load(arm);
    mat.useRoughnessFromMetallicTextureAlpha = false;
    mat.useRoughnessFromMetallicTextureGreen = true;
    mat.useMetallnessFromMetallicTextureBlue = true;
    mat.useAmbientOcclusionFromMetallicTextureRed = true;
  }
  const lighting = new RoomLight(mat);
  function scale(width: number, length: number) {
    for (const tex of [
      mat.albedoTexture,
      mat.bumpTexture,
      mat.metallicTexture,
    ]) {
      if (tex instanceof Texture) {
        tex.uScale = width / repeat;
        tex.vScale = length / repeat;
      }
    }
  }
  return { mat, lighting, scale };
}
export function createFloor(scene: Scene) {
  const rubber = surface(
    scene,
    'speckled rubber',
    'rubber.webp',
    'rubber-normal.webp',
    0.74,
    0.045,
    1.65,
  );
  const concrete = surface(
    scene,
    'honed concrete',
    'concrete-Diffuse.jpg',
    'concrete-nor_gl.jpg',
    0.86,
    0,
    4,
    'concrete-arm.jpg',
  );
  return (r: RoomSize, d: GymDesign, kind: 'rubber' | 'concrete') => {
    const f = kind === 'concrete' ? concrete : rubber;
    f.scale(r.width, r.depth);
    f.lighting.configure(r, d, kind);
    f.mat.albedoColor = Color3.FromHexString(d.floorColor)
      .toLinearSpace()
      .scale(kind === 'concrete' ? 6.6 : 3.7);
    f.mat.environmentIntensity =
      (kind === 'concrete' ? 0.73 : 0.55) * Math.sqrt(d.brightness);
    return f.mat;
  };
}
