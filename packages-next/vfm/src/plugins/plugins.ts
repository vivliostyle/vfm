import { defaultHandlers, type Handler } from 'mdast-util-to-hast';
import type { Pluggable, PluggableList } from 'unified';
import * as v from 'valibot';
import type { AnyPlugin } from '../utils.js';

/**
 * Factory of an mdast to hast handler for one node type.
 *
 * Curried like the other customizers of VFM: the outer function receives what
 * VFM supplies and returns the handler. `base` is the handler that would run
 * without the customization: the one of VFM, else the default of
 * mdast-util-to-hast. It can always be called, whatever the node type is.
 */
export type HandlerFactory = ({ base }: { base: Handler }) => Handler;

/**
 * Plugins and handlers that run together with the built-in ones.
 *
 * Every insertion point is defined by the state of the tree, not by a position
 * in the list of built-in plugins. The list itself is internal.
 *
 * The hast has the structure of the output: the document (`<html>`, `<head>`
 * and `<body>` with the content), or the content alone with `partial`.
 */
export interface UserPlugins {
  /** Right after parsing, before the mdast transforms of VFM. */
  preMdast?: PluggableList | undefined;
  /** After the mdast transforms of VFM, right before the conversion to hast. */
  postMdast?: PluggableList | undefined;
  /** Handlers of the conversion to hast, keyed by mdast node type. */
  handlers?: Record<string, HandlerFactory> | undefined;
  /** After raw HTML became elements, before the hast transforms of VFM. */
  preHast?: PluggableList | undefined;
  /** After the hast transforms of VFM. */
  postHast?: PluggableList | undefined;
}

/**
 * Whether a value has the shape of a unified `Preset`. As in unified, a preset
 * needs `plugins` or `settings`, and the plugins are checked recursively.
 * @param value - Value to test.
 * @returns `true` for a `Preset`.
 */
const isPreset = (value: unknown): boolean => {
  if (typeof value !== 'object' || value === null) return false;
  if (!('plugins' in value) && !('settings' in value)) return false;
  const { plugins, settings } = value as {
    plugins?: unknown;
    settings?: unknown;
  };
  return (
    (plugins === undefined ||
      (Array.isArray(plugins) && plugins.every(isPluggable))) &&
    (settings === undefined ||
      (typeof settings === 'object' && settings !== null))
  );
};

/**
 * Whether a value has the shape of a unified `Pluggable`: a plugin, a tuple of
 * a plugin and its parameters, or a preset.
 * @param value - Value to test.
 * @returns `true` for a `Pluggable`.
 */
const isPluggable = (value: unknown): boolean =>
  Array.isArray(value)
    ? typeof value[0] === 'function'
    : typeof value === 'function' || isPreset(value);

/**
 * Create the schema of one insertion point.
 * @param description - Description of the insertion point.
 * @returns Schema.
 */
const pluggableListSchema = (description: string) =>
  v.optional(
    v.pipe(
      v.array(v.custom<Pluggable>(isPluggable)),
      v.metadata({ typeString: 'import("unified").PluggableList' }),
      v.description(description),
    ),
  );

export const UserPluginsSchema: v.GenericSchema<UserPlugins> = v.object({
  preMdast: pluggableListSchema(
    'remark plugins to run right after parsing, before the mdast transforms of VFM.',
  ),
  postMdast: pluggableListSchema(
    'remark plugins to run after the mdast transforms of VFM, right before the conversion to hast.',
  ),
  handlers: v.optional(
    v.pipe(
      v.record(
        v.string(),
        v.pipe(
          v.function() as v.GenericSchema<HandlerFactory>,
          v.metadata({
            typeString:
              '({ base }: { base: import("mdast-util-to-hast").Handler }) => import("mdast-util-to-hast").Handler',
          }),
        ),
      ),
      v.description(
        'Handlers of the mdast to hast conversion, keyed by mdast node type. `base` is the handler that would run otherwise.',
      ),
    ),
  ),
  preHast: pluggableListSchema(
    'rehype plugins to run after raw HTML became elements, before the hast transforms of VFM. The tree is the document, or the content alone with `partial`.',
  ),
  postHast: pluggableListSchema(
    'rehype plugins to run after the hast transforms of VFM. The tree is the document, or the content alone with `partial`.',
  ),
});

export interface PluginsOptions {
  plugins?: UserPlugins | undefined;
}

export const PluginsOptionsSchema: v.GenericSchema<PluginsOptions> = v.object({
  plugins: v.optional(
    v.pipe(
      UserPluginsSchema,
      v.description(
        'Plugins and handlers that run together with the built-in ones.',
      ),
    ),
  ),
});

/**
 * Prepare the plugins of one insertion point for `unified().use()`.
 *
 * unified identifies a plugin by its function: using one again reconfigures
 * the first entry instead of adding another. Without a wrapper,
 * `[remarkGfm, false]` would turn off the built-in remark-gfm, and a plugin
 * given to both `preHast` and `postHast` would run at the former only. The
 * wrappers are shared within the list, so the rule of unified still applies
 * there.
 * @param plugins - Plugins of one insertion point.
 * @returns Plugins that cannot collide with those outside of the list.
 */
export const isolatePlugins = (plugins: PluggableList = []): PluggableList => {
  const wrappers = new Map<AnyPlugin, AnyPlugin>();

  /**
   * Wrap a plugin function, reusing the wrapper of the same function.
   * @param plugin - Plugin.
   * @returns Wrapper.
   */
  const wrapPlugin = (plugin: AnyPlugin): AnyPlugin => {
    let wrapper = wrappers.get(plugin);
    if (!wrapper) {
      wrapper = function (...parameters) {
        return plugin.apply(this, parameters);
      };
      wrappers.set(plugin, wrapper);
    }
    return wrapper;
  };

  /**
   * Wrap the plugin functions of a pluggable value.
   * @param pluggable - Plugin, tuple or preset.
   * @returns Value of the same shape.
   */
  const wrap = (pluggable: Pluggable): Pluggable => {
    if (typeof pluggable === 'function') return wrapPlugin(pluggable);
    if (Array.isArray(pluggable)) {
      const [plugin, ...parameters] = pluggable;
      return [wrapPlugin(plugin), ...parameters];
    }
    return pluggable.plugins
      ? { ...pluggable, plugins: pluggable.plugins.map(wrap) }
      : pluggable;
  };

  return plugins.map(wrap);
};

/**
 * Handler for a node type that neither VFM nor mdast-util-to-hast knows. Same
 * as the internal fallback of mdast-util-to-hast, which is not exported: text
 * for a literal, otherwise a `<div>` with the children.
 * @param state - State of the conversion.
 * @param node - mdast node.
 * @returns hast node.
 */
const unknownHandler: Handler = (state, node) => {
  const data = node.data ?? {};
  const result =
    'value' in node &&
    !(Object.hasOwn(data, 'hProperties') || Object.hasOwn(data, 'hChildren'))
      ? { type: 'text' as const, value: node.value as string }
      : {
          type: 'element' as const,
          tagName: 'div',
          properties: {},
          children: state.all(node),
        };
  state.patch(node, result);
  return state.applyData(node, result);
};

/**
 * Merge the handlers of the user into those of VFM.
 * @param builtin - Handlers of VFM. `undefined` means "use the default of
 *   mdast-util-to-hast"; such entries are left out, since they would overwrite
 *   the defaults in remark-rehype.
 * @param factories - Handler factories of the user.
 * @returns Handlers for remark-rehype.
 * @throws TypeError when a factory does not return a function, which is what
 *   a plain `(state, node)` handler does.
 */
export const resolveHandlers = (
  builtin: Record<string, Handler | undefined>,
  factories: Record<string, HandlerFactory> = {},
): Record<string, Handler> => {
  const handlers = new Map<string, Handler>();
  for (const [type, handler] of Object.entries(builtin)) {
    if (handler) handlers.set(type, handler);
  }
  // The cast is for the `root` handler, which returns a root and not an element.
  const defaults = new Map(
    Object.entries(defaultHandlers) as [string, Handler][],
  );

  for (const [type, factory] of Object.entries(factories)) {
    const base = handlers.get(type) ?? defaults.get(type) ?? unknownHandler;
    const handler: unknown = factory({ base });
    if (typeof handler !== 'function') {
      throw new TypeError(
        `plugins.handlers.${type} must be curried: ({ base }) => (state, node, parent) => element`,
      );
    }
    handlers.set(type, handler as Handler);
  }

  return Object.fromEntries(handlers);
};
