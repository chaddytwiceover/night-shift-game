export interface WebGLCapabilityReport {
  supported: boolean;
  isSoftwareGl: boolean;
  rendererName: string;
}

let cachedReport: WebGLCapabilityReport | null = null;

/**
 * Probes WebGL2 hardware vs. software renderer strictly from the GPU renderer string
 * (never User-Agent). Releases the probe context immediately to avoid context exhaustion.
 */
export function detectWebGLCapabilities(): WebGLCapabilityReport {
  if (cachedReport) return cachedReport;

  if (typeof document === 'undefined') {
    cachedReport = {
      supported: false,
      isSoftwareGl: true,
      rendererName: 'Unavailable',
    };
    return cachedReport;
  }

  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) {
      cachedReport = {
        supported: false,
        isSoftwareGl: true,
        rendererName: 'No WebGL Context',
      };
      return cachedReport;
    }

    const debugInfo = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererParam = debugInfo ? debugInfo.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const rawRenderer = String(gl.getParameter(rendererParam) || 'Unknown Renderer');
    const isSoftwareGl =
      /SwiftShader|llvmpipe|softpipe|Software|Basic Render|Mesa OffScreen/i.test(rawRenderer);

    gl.getExtension('WEBGL_lose_context')?.loseContext();

    cachedReport = {
      supported: true,
      isSoftwareGl,
      rendererName: rawRenderer,
    };
    return cachedReport;
  } catch {
    cachedReport = {
      supported: false,
      isSoftwareGl: true,
      rendererName: 'Probe Error',
    };
    return cachedReport;
  }
}
