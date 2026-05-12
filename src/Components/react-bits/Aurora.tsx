import { useEffect, useRef } from 'react'
import { Color, Mesh, Program, Renderer, Triangle } from 'ogl'

type AuroraProps = {
  colorStops?: string[]
  amplitude?: number
  blend?: number
  speed?: number
  className?: string
}

const vertexShader = `#version 300 es
in vec2 position;
void main() {
  gl_Position = vec4(position, 0.0, 1.0);
}`

const fragmentShader = `#version 300 es
precision highp float;

uniform float uTime;
uniform float uAmplitude;
uniform float uBlend;
uniform vec3 uColorStops[3];
uniform vec2 uResolution;
out vec4 fragColor;

vec3 permute(vec3 x) {
  return mod(((x * 34.0) + 1.0) * x, 289.0);
}

float snoise(vec2 v) {
  const vec4 C = vec4(0.211324865405187, 0.366025403784439, -0.577350269189626, 0.024390243902439);
  vec2 i = floor(v + dot(v, C.yy));
  vec2 x0 = v - i + dot(i, C.xx);
  vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i = mod(i, 289.0);

  vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
  vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
  m = m * m;
  m = m * m;

  vec3 x = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 ox = floor(x + 0.5);
  vec3 a0 = x - ox;
  m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);

  vec3 g;
  g.x = a0.x * x0.x + h.x * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}

struct ColorStop {
  vec3 color;
  float position;
};

#define COLOR_RAMP(colors, factor, finalColor) {              \
  int index = 0;                                               \
  for (int i = 0; i < 2; i++) {                                \
    ColorStop currentColor = colors[i];                        \
    bool isInBetween = currentColor.position <= factor;        \
    index = int(mix(float(index), float(i), float(isInBetween))); \
  }                                                           \
  ColorStop currentColor = colors[index];                      \
  ColorStop nextColor = colors[index + 1];                     \
  float range = nextColor.position - currentColor.position;    \
  float lerpFactor = (factor - currentColor.position) / range; \
  finalColor = mix(currentColor.color, nextColor.color, lerpFactor); \
}

void main() {
  vec2 uv = gl_FragCoord.xy / uResolution;

  ColorStop colors[3];
  colors[0] = ColorStop(uColorStops[0], 0.0);
  colors[1] = ColorStop(uColorStops[1], 0.5);
  colors[2] = ColorStop(uColorStops[2], 1.0);

  vec3 rampColor;
  COLOR_RAMP(colors, uv.x, rampColor);

  float height = snoise(vec2(uv.x * 2.0 + uTime * 0.08, uTime * 0.22)) * 0.5 * uAmplitude;
  height = exp(height);
  height = (uv.y * 2.0 - height + 0.2);
  float intensity = 0.6 * height;

  float midPoint = 0.2;
  float auroraAlpha = smoothstep(midPoint - uBlend * 0.5, midPoint + uBlend * 0.5, intensity);

  vec3 finalColor = intensity * rampColor;
  fragColor = vec4(finalColor * auroraAlpha, auroraAlpha);
}`

const toUniformStops = (stops: string[]) => {
  const colors = stops.length >= 3 ? stops.slice(0, 3) : ['#00d8ff', '#7c3aed', '#f8d66d']
  return colors.map((color) => {
    const parsed = new Color(color)
    return [parsed.r, parsed.g, parsed.b]
  })
}

export default function Aurora({
  colorStops = ['#00d8ff', '#7c3aed', '#f8d66d'],
  amplitude = 1,
  blend = 0.45,
  speed = 0.65,
  className = '',
}: AuroraProps) {
  const containerRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    const container = containerRef.current

    if (!container) {
      return
    }

    let renderer: Renderer | null = null
    let frameId = 0

    try {
      renderer = new Renderer({
        alpha: true,
        antialias: true,
        dpr: Math.min(window.devicePixelRatio || 1, 2),
      })
    } catch {
      return
    }

    const gl = renderer.gl
    const canvas = gl.canvas

    canvas.className = 'h-full w-full'
    container.appendChild(canvas)
    gl.clearColor(0, 0, 0, 0)

    const geometry = new Triangle(gl)
    const program = new Program(gl, {
      vertex: vertexShader,
      fragment: fragmentShader,
      uniforms: {
        uTime: { value: 0 },
        uAmplitude: { value: amplitude },
        uBlend: { value: blend },
        uColorStops: { value: toUniformStops(colorStops) },
        uResolution: { value: [container.offsetWidth, container.offsetHeight] },
      },
      transparent: true,
      depthTest: false,
      depthWrite: false,
    })
    const mesh = new Mesh(gl, { geometry, program })

    const resize = () => {
      const width = container.offsetWidth
      const height = container.offsetHeight

      renderer?.setSize(width, height)
      program.uniforms.uResolution.value = [width, height]
    }

    const animate = (time: number) => {
      program.uniforms.uTime.value = time * 0.001 * speed
      program.uniforms.uAmplitude.value = amplitude
      program.uniforms.uBlend.value = blend
      program.uniforms.uColorStops.value = toUniformStops(colorStops)

      renderer?.render({ scene: mesh })
      frameId = requestAnimationFrame(animate)
    }

    window.addEventListener('resize', resize)
    resize()
    frameId = requestAnimationFrame(animate)

    return () => {
      cancelAnimationFrame(frameId)
      window.removeEventListener('resize', resize)
      canvas.remove()
      program.remove()
    }
  }, [amplitude, blend, colorStops, speed])

  return <div ref={containerRef} className={`pointer-events-none h-full w-full ${className}`} />
}
