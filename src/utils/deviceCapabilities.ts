export interface DeviceGraphicsCapability {
  ultraSupported: boolean;
  reason: string;
  rendererName: string;
  cpuCores: number;
  deviceMemoryGb: number | null;
  maxTextureSize: number;
  isSoftwareRenderer: boolean;
}

let cachedCapability: DeviceGraphicsCapability | null = null;

export function detectDeviceGraphicsCapability(): DeviceGraphicsCapability {
  if (cachedCapability) return cachedCapability;

  const cpuCores = typeof navigator !== 'undefined' && navigator.hardwareConcurrency
    ? navigator.hardwareConcurrency
    : 4;
  const deviceMemoryGb =
    typeof navigator !== 'undefined' && 'deviceMemory' in navigator
      ? Number((navigator as unknown as { deviceMemory?: number }).deviceMemory ?? 0) || null
      : null;

  const prefersReducedMotion =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const isCoarsePointer =
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(pointer: coarse)').matches;

  let hasWebGL2 = false;
  let isSoftwareRenderer = false;
  let rendererName = 'GPU WebGL Padrão';
  let maxTextureSize = 2048;

  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (gl) {
      hasWebGL2 = true;
      maxTextureSize = Number(gl.getParameter(gl.MAX_TEXTURE_SIZE)) || 4096;
      const debugExt = gl.getExtension('WEBGL_debug_renderer_info');
      const param = debugExt ? debugExt.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const rawRenderer = String(gl.getParameter(param) || '');
      if (rawRenderer) {
        rendererName = rawRenderer;
      }
      isSoftwareRenderer = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(rawRenderer);
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    } else {
      const gl1 = canvas.getContext('webgl');
      if (gl1) {
        maxTextureSize = Number(gl1.getParameter(gl1.MAX_TEXTURE_SIZE)) || 2048;
      }
      rendererName = 'WebGL 1.0 (Legado)';
    }
  } catch {
    hasWebGL2 = false;
  }

  let ultraSupported = true;
  let reason = 'Dispositivo compatível com sombras dinâmicas, alta densidade e anti-aliasing.';

  if (!hasWebGL2) {
    ultraSupported = false;
    reason = 'Indisponível: seu navegador ou dispositivo não possui suporte ativo a WebGL 2.0.';
  } else if (isSoftwareRenderer) {
    ultraSupported = false;
    reason = 'Indisponível: aceleração de GPU por hardware não detectada (renderização via software).';
  } else if (prefersReducedMotion) {
    ultraSupported = false;
    reason = 'Indisponível: modo de movimento reduzido ativo nas preferências do sistema.';
  } else if (maxTextureSize < 4096) {
    ultraSupported = false;
    reason = `Indisponível: limite de textura da GPU (${maxTextureSize}px) abaixo de 4096px.`;
  } else if (deviceMemoryGb !== null && deviceMemoryGb < 4) {
    ultraSupported = false;
    reason = `Indisponível: memória RAM reportada (${deviceMemoryGb} GB) inferior a 4 GB.`;
  } else if (cpuCores < 4) {
    ultraSupported = false;
    reason = `Indisponível: processador com ${cpuCores} núcleos (mínimo de 4 núcleos para Ultra).`;
  } else if (isCoarsePointer && cpuCores <= 4 && (deviceMemoryGb === null || deviceMemoryGb <= 4)) {
    ultraSupported = false;
    reason = 'Indisponível: dispositivo móvel com capacidade gráfica limitada para o perfil Ultra.';
  }

  cachedCapability = {
    ultraSupported,
    reason,
    rendererName,
    cpuCores,
    deviceMemoryGb,
    maxTextureSize,
    isSoftwareRenderer
  };

  return cachedCapability;
}
