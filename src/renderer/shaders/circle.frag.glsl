precision mediump float;
uniform vec4 u_color;
uniform float u_opacity;
varying vec2 v_uv;

void main() {
  float dist = length(v_uv - vec2(0.5));
  float alpha = 1.0 - smoothstep(0.48, 0.50, dist);
  gl_FragColor = vec4(u_color.rgb, u_color.a * u_opacity * alpha);
}
