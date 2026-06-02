precision mediump float;
uniform vec4 u_color;
uniform float u_opacity;
varying vec2 v_uv;

void main() {
  gl_FragColor = vec4(u_color.rgb, u_color.a * u_opacity);
}
