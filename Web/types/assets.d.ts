/** Lets browser-free layers import audio assets as URLs without the full Vite client types. */
declare module '*.mp3' {
  const url: string;
  export default url;
}
