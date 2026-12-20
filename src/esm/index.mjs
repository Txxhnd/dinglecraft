// @ts-check
import { createErrorHandler } from './errors.mjs';
import { createResourceManager } from './resources.mjs';
import { createEntityManager } from './entities.mjs';
import { createGameState } from './state.mjs';
import { createFrameLoop } from './loop.mjs';

/**
 * Create the modular Dinglecraft runtime container.
 * @param {{ notify?: (msg: string) => void }} [opts]
 */
export function createRuntime(opts = {}) {
  const errors = createErrorHandler({ notify: opts.notify });
  const resources = createResourceManager();
  const entities = createEntityManager();
  const state = createGameState();
  return { errors, resources, entities, state, createFrameLoop };
}

export {
  createErrorHandler,
  createResourceManager,
  createEntityManager,
  createGameState,
  createFrameLoop,
};
