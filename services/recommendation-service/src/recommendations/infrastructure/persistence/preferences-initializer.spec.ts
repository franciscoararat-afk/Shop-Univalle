import { afterEach, describe, expect, it, jest } from '@jest/globals';
import { PreferencesInitializer } from './preferences-initializer.js';

describe('Inicialización de preferencias', () => {
  const originalEnvironment = process.env.NODE_ENV;

  afterEach(() => {
    if (originalEnvironment === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = originalEnvironment;
  });

  it('espera la inicialización de la colección en desarrollo', async () => {
    process.env.NODE_ENV = 'development';
    const init = jest.fn<() => Promise<never>>().mockRejectedValue(new Error('MongoDB no disponible'));
    await expect(new PreferencesInitializer({ init }).onApplicationBootstrap()).rejects.toThrow('MongoDB no disponible');
    expect(init).toHaveBeenCalledTimes(1);
  });

  it('no fuerza la inicialización fuera de desarrollo', async () => {
    process.env.NODE_ENV = 'production';
    const init = jest.fn<() => Promise<never>>();
    await new PreferencesInitializer({ init }).onApplicationBootstrap();
    expect(init).not.toHaveBeenCalled();
  });
});
