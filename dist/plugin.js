const __pluginConfig =  {
  "name": "windy-plugin-horske-vlny",
  "version": "0.1.0",
  "icon": "🏔️",
  "title": "Horské vlny",
  "description": "Závětrné vlny nad horami: stoupání, dostup, řez, rotory a mraky z lineárního modelu.",
  "author": "Pavla Vrbová",
  "desktopUI": "rhpane",
  "mobileUI": "fullscreen",
  "desktopWidth": 460,
  "routerPath": "/horske-vlny/:lat?/:lon?",
  "addToContextmenu": true,
  "listenToSingleclick": true,
  "private": true,
  "built": 1798278332908,
  "builtReadable": "2026-12-26T09:45:32.908Z"
};

// transformCode: import bcast from '@windy/broadcast';
const bcast = W.broadcast;

// transformCode: import { getPointForecastData } from '@windy/fetch';
const { getPointForecastData } = W.fetch;

// transformCode: import { map } from '@windy/map';
const { map } = W.map;

// transformCode: import { singleclick } from '@windy/singleclick';
const { singleclick } = W.singleclick;

// transformCode: import store from '@windy/store';
const store = W.store;


/** @returns {void} */
function noop() {}

function run(fn) {
	return fn();
}

function blank_object() {
	return Object.create(null);
}

/**
 * @param {Function[]} fns
 * @returns {void}
 */
function run_all(fns) {
	fns.forEach(run);
}

/**
 * @param {any} thing
 * @returns {thing is Function}
 */
function is_function(thing) {
	return typeof thing === 'function';
}

/** @returns {boolean} */
function safe_not_equal(a, b) {
	return a != a ? b == b : a !== b || (a && typeof a === 'object') || typeof a === 'function';
}

/** @returns {boolean} */
function is_empty(obj) {
	return Object.keys(obj).length === 0;
}

/**
 * @param {Node} target
 * @param {Node} node
 * @returns {void}
 */
function append(target, node) {
	target.appendChild(node);
}

/**
 * @param {Node} target
 * @param {string} style_sheet_id
 * @param {string} styles
 * @returns {void}
 */
function append_styles(target, style_sheet_id, styles) {
	const append_styles_to = get_root_for_style(target);
	if (!append_styles_to.getElementById(style_sheet_id)) {
		const style = element('style');
		style.id = style_sheet_id;
		style.textContent = styles;
		append_stylesheet(append_styles_to, style);
	}
}

/**
 * @param {Node} node
 * @returns {ShadowRoot | Document}
 */
function get_root_for_style(node) {
	if (!node) return document;
	const root = node.getRootNode ? node.getRootNode() : node.ownerDocument;
	if (root && /** @type {ShadowRoot} */ (root).host) {
		return /** @type {ShadowRoot} */ (root);
	}
	return node.ownerDocument;
}

/**
 * @param {ShadowRoot | Document} node
 * @param {HTMLStyleElement} style
 * @returns {CSSStyleSheet}
 */
function append_stylesheet(node, style) {
	append(/** @type {Document} */ (node).head || node, style);
	return style.sheet;
}

/**
 * @param {Node} target
 * @param {Node} node
 * @param {Node} [anchor]
 * @returns {void}
 */
function insert(target, node, anchor) {
	target.insertBefore(node, anchor || null);
}

/**
 * @param {Node} node
 * @returns {void}
 */
function detach(node) {
	if (node.parentNode) {
		node.parentNode.removeChild(node);
	}
}

/**
 * @returns {void} */
function destroy_each(iterations, detaching) {
	for (let i = 0; i < iterations.length; i += 1) {
		if (iterations[i]) iterations[i].d(detaching);
	}
}

/**
 * @template {keyof HTMLElementTagNameMap} K
 * @param {K} name
 * @returns {HTMLElementTagNameMap[K]}
 */
function element(name) {
	return document.createElement(name);
}

/**
 * @param {string} data
 * @returns {Text}
 */
function text(data) {
	return document.createTextNode(data);
}

/**
 * @returns {Text} */
function space() {
	return text(' ');
}

/**
 * @param {EventTarget} node
 * @param {string} event
 * @param {EventListenerOrEventListenerObject} handler
 * @param {boolean | AddEventListenerOptions | EventListenerOptions} [options]
 * @returns {() => void}
 */
function listen(node, event, handler, options) {
	node.addEventListener(event, handler, options);
	return () => node.removeEventListener(event, handler, options);
}

/**
 * @param {Element} node
 * @param {string} attribute
 * @param {string} [value]
 * @returns {void}
 */
function attr(node, attribute, value) {
	if (value == null) node.removeAttribute(attribute);
	else if (node.getAttribute(attribute) !== value) node.setAttribute(attribute, value);
}

/** @returns {number} */
function to_number(value) {
	return value === '' ? null : +value;
}

/**
 * @param {Element} element
 * @returns {ChildNode[]}
 */
function children(element) {
	return Array.from(element.childNodes);
}

/**
 * @param {Text} text
 * @param {unknown} data
 * @returns {void}
 */
function set_data(text, data) {
	data = '' + data;
	if (text.data === data) return;
	text.data = /** @type {string} */ (data);
}

/**
 * @returns {void} */
function set_input_value(input, value) {
	input.value = value == null ? '' : value;
}

/**
 * @returns {void} */
function set_style(node, key, value, important) {
	if (value == null) {
		node.style.removeProperty(key);
	} else {
		node.style.setProperty(key, value, '');
	}
}

/**
 * @returns {void} */
function select_option(select, value, mounting) {
	for (let i = 0; i < select.options.length; i += 1) {
		const option = select.options[i];
		if (option.__value === value) {
			option.selected = true;
			return;
		}
	}
	if (!mounting || value !== undefined) {
		select.selectedIndex = -1; // no option should be selected
	}
}

function select_value(select) {
	const selected_option = select.querySelector(':checked');
	return selected_option && selected_option.__value;
}
// unfortunately this can't be a constant as that wouldn't be tree-shakeable
// so we cache the result instead

/**
 * @type {boolean} */
let crossorigin;

/**
 * @returns {boolean} */
function is_crossorigin() {
	if (crossorigin === undefined) {
		crossorigin = false;
		try {
			if (typeof window !== 'undefined' && window.parent) {
				void window.parent.document;
			}
		} catch (error) {
			crossorigin = true;
		}
	}
	return crossorigin;
}

/**
 * @param {HTMLElement} node
 * @param {() => void} fn
 * @returns {() => void}
 */
function add_iframe_resize_listener(node, fn) {
	const computed_style = getComputedStyle(node);
	if (computed_style.position === 'static') {
		node.style.position = 'relative';
	}
	const iframe = element('iframe');
	iframe.setAttribute(
		'style',
		'display: block; position: absolute; top: 0; left: 0; width: 100%; height: 100%; ' +
			'overflow: hidden; border: 0; opacity: 0; pointer-events: none; z-index: -1;'
	);
	iframe.setAttribute('aria-hidden', 'true');
	iframe.tabIndex = -1;
	const crossorigin = is_crossorigin();

	/**
	 * @type {() => void}
	 */
	let unsubscribe;
	if (crossorigin) {
		iframe.src = "data:text/html,<script>onresize=function(){parent.postMessage(0,'*')}</script>";
		unsubscribe = listen(
			window,
			'message',
			/** @param {MessageEvent} event */ (event) => {
				if (event.source === iframe.contentWindow) fn();
			}
		);
	} else {
		iframe.src = 'about:blank';
		iframe.onload = () => {
			unsubscribe = listen(iframe.contentWindow, 'resize', fn);
			// make sure an initial resize event is fired _after_ the iframe is loaded (which is asynchronous)
			// see https://github.com/sveltejs/svelte/issues/4233
			fn();
		};
	}
	append(node, iframe);
	return () => {
		if (crossorigin) {
			unsubscribe();
		} else if (unsubscribe && iframe.contentWindow) {
			unsubscribe();
		}
		detach(iframe);
	};
}

/**
 * @returns {void} */
function toggle_class(element, name, toggle) {
	// The `!!` is required because an `undefined` flag means flipping the current state.
	element.classList.toggle(name, !!toggle);
}

/**
 * @typedef {Node & {
 * 	claim_order?: number;
 * 	hydrate_init?: true;
 * 	actual_end_child?: NodeEx;
 * 	childNodes: NodeListOf<NodeEx>;
 * }} NodeEx
 */

/** @typedef {ChildNode & NodeEx} ChildNodeEx */

/** @typedef {NodeEx & { claim_order: number }} NodeEx2 */

/**
 * @typedef {ChildNodeEx[] & {
 * 	claim_info?: {
 * 		last_index: number;
 * 		total_claimed: number;
 * 	};
 * }} ChildNodeArray
 */

let current_component;

/** @returns {void} */
function set_current_component(component) {
	current_component = component;
}

function get_current_component() {
	if (!current_component) throw new Error('Function called outside component initialization');
	return current_component;
}

/**
 * The `onMount` function schedules a callback to run as soon as the component has been mounted to the DOM.
 * It must be called during the component's initialisation (but doesn't need to live *inside* the component;
 * it can be called from an external module).
 *
 * If a function is returned _synchronously_ from `onMount`, it will be called when the component is unmounted.
 *
 * `onMount` does not run inside a [server-side component](https://svelte.dev/docs#run-time-server-side-component-api).
 *
 * https://svelte.dev/docs/svelte#onmount
 * @template T
 * @param {() => import('./private.js').NotFunction<T> | Promise<import('./private.js').NotFunction<T>> | (() => any)} fn
 * @returns {void}
 */
function onMount(fn) {
	get_current_component().$$.on_mount.push(fn);
}

/**
 * Schedules a callback to run immediately before the component is unmounted.
 *
 * Out of `onMount`, `beforeUpdate`, `afterUpdate` and `onDestroy`, this is the
 * only one that runs inside a server-side component.
 *
 * https://svelte.dev/docs/svelte#ondestroy
 * @param {() => any} fn
 * @returns {void}
 */
function onDestroy(fn) {
	get_current_component().$$.on_destroy.push(fn);
}

const dirty_components = [];
const binding_callbacks = [];

let render_callbacks = [];

const flush_callbacks = [];

const resolved_promise = /* @__PURE__ */ Promise.resolve();

let update_scheduled = false;

/** @returns {void} */
function schedule_update() {
	if (!update_scheduled) {
		update_scheduled = true;
		resolved_promise.then(flush);
	}
}

/** @returns {Promise<void>} */
function tick() {
	schedule_update();
	return resolved_promise;
}

/** @returns {void} */
function add_render_callback(fn) {
	render_callbacks.push(fn);
}

// flush() calls callbacks in this order:
// 1. All beforeUpdate callbacks, in order: parents before children
// 2. All bind:this callbacks, in reverse order: children before parents.
// 3. All afterUpdate callbacks, in order: parents before children. EXCEPT
//    for afterUpdates called during the initial onMount, which are called in
//    reverse order: children before parents.
// Since callbacks might update component values, which could trigger another
// call to flush(), the following steps guard against this:
// 1. During beforeUpdate, any updated components will be added to the
//    dirty_components array and will cause a reentrant call to flush(). Because
//    the flush index is kept outside the function, the reentrant call will pick
//    up where the earlier call left off and go through all dirty components. The
//    current_component value is saved and restored so that the reentrant call will
//    not interfere with the "parent" flush() call.
// 2. bind:this callbacks cannot trigger new flush() calls.
// 3. During afterUpdate, any updated components will NOT have their afterUpdate
//    callback called a second time; the seen_callbacks set, outside the flush()
//    function, guarantees this behavior.
const seen_callbacks = new Set();

let flushidx = 0; // Do *not* move this inside the flush() function

/** @returns {void} */
function flush() {
	// Do not reenter flush while dirty components are updated, as this can
	// result in an infinite loop. Instead, let the inner flush handle it.
	// Reentrancy is ok afterwards for bindings etc.
	if (flushidx !== 0) {
		return;
	}
	const saved_component = current_component;
	do {
		// first, call beforeUpdate functions
		// and update components
		try {
			while (flushidx < dirty_components.length) {
				const component = dirty_components[flushidx];
				flushidx++;
				set_current_component(component);
				update(component.$$);
			}
		} catch (e) {
			// reset dirty state to not end up in a deadlocked state and then rethrow
			dirty_components.length = 0;
			flushidx = 0;
			throw e;
		}
		set_current_component(null);
		dirty_components.length = 0;
		flushidx = 0;
		while (binding_callbacks.length) binding_callbacks.pop()();
		// then, once components are updated, call
		// afterUpdate functions. This may cause
		// subsequent updates...
		for (let i = 0; i < render_callbacks.length; i += 1) {
			const callback = render_callbacks[i];
			if (!seen_callbacks.has(callback)) {
				// ...so guard against infinite loops
				seen_callbacks.add(callback);
				callback();
			}
		}
		render_callbacks.length = 0;
	} while (dirty_components.length);
	while (flush_callbacks.length) {
		flush_callbacks.pop()();
	}
	update_scheduled = false;
	seen_callbacks.clear();
	set_current_component(saved_component);
}

/** @returns {void} */
function update($$) {
	if ($$.fragment !== null) {
		$$.update();
		run_all($$.before_update);
		const dirty = $$.dirty;
		$$.dirty = [-1];
		$$.fragment && $$.fragment.p($$.ctx, dirty);
		$$.after_update.forEach(add_render_callback);
	}
}

/**
 * Useful for example to execute remaining `afterUpdate` callbacks before executing `destroy`.
 * @param {Function[]} fns
 * @returns {void}
 */
function flush_render_callbacks(fns) {
	const filtered = [];
	const targets = [];
	render_callbacks.forEach((c) => (fns.indexOf(c) === -1 ? filtered.push(c) : targets.push(c)));
	targets.forEach((c) => c());
	render_callbacks = filtered;
}

const outroing = new Set();

/**
 * @param {import('./private.js').Fragment} block
 * @param {0 | 1} [local]
 * @returns {void}
 */
function transition_in(block, local) {
	if (block && block.i) {
		outroing.delete(block);
		block.i(local);
	}
}

/** @typedef {1} INTRO */
/** @typedef {0} OUTRO */
/** @typedef {{ direction: 'in' | 'out' | 'both' }} TransitionOptions */
/** @typedef {(node: Element, params: any, options: TransitionOptions) => import('../transition/public.js').TransitionConfig} TransitionFn */

/**
 * @typedef {Object} Outro
 * @property {number} r
 * @property {Function[]} c
 * @property {Object} p
 */

/**
 * @typedef {Object} PendingProgram
 * @property {number} start
 * @property {INTRO|OUTRO} b
 * @property {Outro} [group]
 */

/**
 * @typedef {Object} Program
 * @property {number} a
 * @property {INTRO|OUTRO} b
 * @property {1|-1} d
 * @property {number} duration
 * @property {number} start
 * @property {number} end
 * @property {Outro} [group]
 */

// general each functions:

function ensure_array_like(array_like_or_iterator) {
	return array_like_or_iterator?.length !== undefined
		? array_like_or_iterator
		: Array.from(array_like_or_iterator);
}

/** @returns {void} */
function mount_component(component, target, anchor) {
	const { fragment, after_update } = component.$$;
	fragment && fragment.m(target, anchor);
	// onMount happens before the initial afterUpdate
	add_render_callback(() => {
		const new_on_destroy = component.$$.on_mount.map(run).filter(is_function);
		// if the component was destroyed immediately
		// it will update the `$$.on_destroy` reference to `null`.
		// the destructured on_destroy may still reference to the old array
		if (component.$$.on_destroy) {
			component.$$.on_destroy.push(...new_on_destroy);
		} else {
			// Edge case - component was destroyed immediately,
			// most likely as a result of a binding initialising
			run_all(new_on_destroy);
		}
		component.$$.on_mount = [];
	});
	after_update.forEach(add_render_callback);
}

/** @returns {void} */
function destroy_component(component, detaching) {
	const $$ = component.$$;
	if ($$.fragment !== null) {
		flush_render_callbacks($$.after_update);
		run_all($$.on_destroy);
		$$.fragment && $$.fragment.d(detaching);
		// TODO null out other refs, including component.$$ (but need to
		// preserve final state?)
		$$.on_destroy = $$.fragment = null;
		$$.ctx = [];
	}
}

/** @returns {void} */
function make_dirty(component, i) {
	if (component.$$.dirty[0] === -1) {
		dirty_components.push(component);
		schedule_update();
		component.$$.dirty.fill(0);
	}
	component.$$.dirty[(i / 31) | 0] |= 1 << i % 31;
}

// TODO: Document the other params
/**
 * @param {SvelteComponent} component
 * @param {import('./public.js').ComponentConstructorOptions} options
 *
 * @param {import('./utils.js')['not_equal']} not_equal Used to compare props and state values.
 * @param {(target: Element | ShadowRoot) => void} [append_styles] Function that appends styles to the DOM when the component is first initialised.
 * This will be the `add_css` function from the compiled component.
 *
 * @returns {void}
 */
function init(
	component,
	options,
	instance,
	create_fragment,
	not_equal,
	props,
	append_styles = null,
	dirty = [-1]
) {
	const parent_component = current_component;
	set_current_component(component);
	/** @type {import('./private.js').T$$} */
	const $$ = (component.$$ = {
		fragment: null,
		ctx: [],
		// state
		props,
		update: noop,
		not_equal,
		bound: blank_object(),
		// lifecycle
		on_mount: [],
		on_destroy: [],
		on_disconnect: [],
		before_update: [],
		after_update: [],
		context: new Map(options.context || (parent_component ? parent_component.$$.context : [])),
		// everything else
		callbacks: blank_object(),
		dirty,
		skip_bound: false,
		root: options.target || parent_component.$$.root
	});
	append_styles && append_styles($$.root);
	let ready = false;
	$$.ctx = instance
		? instance(component, options.props || {}, (i, ret, ...rest) => {
				const value = rest.length ? rest[0] : ret;
				if ($$.ctx && not_equal($$.ctx[i], ($$.ctx[i] = value))) {
					if (!$$.skip_bound && $$.bound[i]) $$.bound[i](value);
					if (ready) make_dirty(component, i);
				}
				return ret;
		  })
		: [];
	$$.update();
	ready = true;
	run_all($$.before_update);
	// `false` as a special case of no DOM component
	$$.fragment = create_fragment ? create_fragment($$.ctx) : false;
	if (options.target) {
		if (options.hydrate) {
			// TODO: what is the correct type here?
			// @ts-expect-error
			const nodes = children(options.target);
			$$.fragment && $$.fragment.l(nodes);
			nodes.forEach(detach);
		} else {
			// eslint-disable-next-line @typescript-eslint/no-non-null-assertion
			$$.fragment && $$.fragment.c();
		}
		if (options.intro) transition_in(component.$$.fragment);
		mount_component(component, options.target, options.anchor);
		flush();
	}
	set_current_component(parent_component);
}

/**
 * Base class for Svelte components. Used when dev=false.
 *
 * @template {Record<string, any>} [Props=any]
 * @template {Record<string, any>} [Events=any]
 */
class SvelteComponent {
	/**
	 * ### PRIVATE API
	 *
	 * Do not use, may change at any time
	 *
	 * @type {any}
	 */
	$$ = undefined;
	/**
	 * ### PRIVATE API
	 *
	 * Do not use, may change at any time
	 *
	 * @type {any}
	 */
	$$set = undefined;

	/** @returns {void} */
	$destroy() {
		destroy_component(this, 1);
		this.$destroy = noop;
	}

	/**
	 * @template {Extract<keyof Events, string>} K
	 * @param {K} type
	 * @param {((e: Events[K]) => void) | null | undefined} callback
	 * @returns {() => void}
	 */
	$on(type, callback) {
		if (!is_function(callback)) {
			return noop;
		}
		const callbacks = this.$$.callbacks[type] || (this.$$.callbacks[type] = []);
		callbacks.push(callback);
		return () => {
			const index = callbacks.indexOf(callback);
			if (index !== -1) callbacks.splice(index, 1);
		};
	}

	/**
	 * @param {Partial<Props>} props
	 * @returns {void}
	 */
	$set(props) {
		if (this.$$set && !is_empty(props)) {
			this.$$.skip_bound = true;
			this.$$set(props);
			this.$$.skip_bound = false;
		}
	}
}

/**
 * @typedef {Object} CustomElementPropDefinition
 * @property {string} [attribute]
 * @property {boolean} [reflect]
 * @property {'String'|'Boolean'|'Number'|'Array'|'Object'} [type]
 */

// generated during release, do not modify

const PUBLIC_VERSION = '4';

if (typeof window !== 'undefined')
	// @ts-ignore
	(window.__svelte || (window.__svelte = { v: new Set() })).v.add(PUBLIC_VERSION);

const config = {
    name: 'windy-plugin-horske-vlny',
    title: 'Horské vlny'};

/** Svislý profil atmosféry na rovnoměrné síti z modelové sondáže. */ const DZ = 200;
const NZ = 81;
/** Dodané hodnoty sondáže → hladiny. Chybějící hodnoty přeskočí. */ function parseSounding(d, i) {
    const out = [];
    const num = (key)=>{
        const x = d[key]?.[i];
        return typeof x === 'number' && isFinite(x) ? x : null;
    };
    for (const key of Object.keys(d)){
        const m = /^gh-(\d+)h$/.exec(key);
        if (!m) {
            continue;
        }
        const L = `${m[1]}h`;
        const gh = num(key);
        const temp = num(`temp-${L}`);
        const wind = num(`wind-${L}`);
        const dir = num(`windDir-${L}`);
        if (gh === null || temp === null || wind === null || dir === null) {
            continue;
        }
        let dew = num(`dewPoint-${L}`);
        if (dew === null) {
            const rh = Math.max(1, num(`rh-${L}`) ?? 50);
            const g = Math.log(rh / 100) + 17.625 * (temp - 273.15) / (temp - 30.11);
            dew = 273.15 + 243.04 * g / (17.625 - g);
        }
        out.push({
            gh,
            temp,
            p: Number(m[1]),
            wind,
            dir,
            dew: Math.min(dew, temp)
        });
    }
    return out.sort((a, b)=>a.gh - b.gh);
}
function smooth(a, passes) {
    let s = Float64Array.from(a);
    for(let p = 0; p < passes; p++){
        const t = Float64Array.from(s);
        for(let i = 1; i < s.length - 1; i++){
            t[i] = 0.25 * s[i - 1] + 0.5 * s[i] + 0.25 * s[i + 1];
        }
        s = t;
    }
    return s;
}
function buildProfile(levels, ref) {
    // Hladiny hluboko pod terénem jsou v modelech jen extrapolace.
    const L = levels.filter((l)=>l.gh > ref - 100);
    if (L.length < 4) {
        throw new Error('Model pro tento bod nedodal dost výškových hladin.');
    }
    const uv = L.map((l)=>{
        const a = l.dir * Math.PI / 180;
        return [
            -l.wind * Math.sin(a),
            -l.wind * Math.cos(a)
        ];
    });
    const theta = L.map((l)=>l.temp * Math.pow(1000 / l.p, 0.2857));
    const at = (z, f, slopeTop = 0)=>{
        const last = L.length - 1;
        if (z <= L[0].gh) {
            return f(0);
        }
        if (z >= L[last].gh) {
            return f(last) + slopeTop * (z - L[last].gh);
        }
        let i = 0;
        while(L[i + 1].gh < z){
            i++;
        }
        const t = (z - L[i].gh) / (L[i + 1].gh - L[i].gh);
        return f(i) * (1 - t) + f(i + 1) * t;
    };
    const make = (f, slope = 0)=>Float64Array.from({
            length: NZ
        }, (_, k)=>at(ref + k * DZ, f, slope));
    const u = smooth(make((i)=>uv[i][0]), 8);
    const v = smooth(make((i)=>uv[i][1]), 8);
    const temp = make((i)=>L[i].temp);
    const spread = make((i)=>L[i].temp - L[i].dew);
    const topData = L[L.length - 1].gh;
    // θ nad daty: horní troposféra 4 K/km, stratosféra 15 K/km
    const lnTh = make((i)=>Math.log(theta[i]), (topData > 10500 ? 0.015 : 0.004) / 320);
    // pod nejnižší hladinou se θ drží konstantní, stabilitu tam přebíráme z hladiny nad ní
    let n2 = new Float64Array(NZ);
    for(let k = 0; k < NZ; k++){
        const a = Math.max(0, k - 1);
        const b = Math.min(NZ - 1, k + 1);
        n2[k] = 9.81 * (lnTh[b] - lnTh[a]) / ((b - a) * DZ);
    }
    const kMin = Math.min(NZ - 1, Math.max(0, Math.ceil((L[0].gh - ref) / DZ) + 1));
    for(let k = 0; k < kMin; k++){
        n2[k] = n2[kMin];
    }
    n2 = smooth(n2, 4).map((x)=>Math.max(1e-6, x));
    const second = (a)=>{
        const r = new Float64Array(NZ);
        for(let k = 1; k < NZ - 1; k++){
            r[k] = (a[k - 1] - 2 * a[k] + a[k + 1]) / (DZ * DZ);
        }
        return r;
    };
    return {
        ref,
        dz: DZ,
        nz: NZ,
        u,
        v,
        uzz: second(u),
        vzz: second(v),
        n2,
        temp,
        spread,
        topData
    };
}
/** Hodnota profilu v nadmořské výšce. */ function sample(p, a, alt) {
    const x = Math.min(p.nz - 1.001, Math.max(0, (alt - p.ref) / p.dz));
    const i = Math.floor(x);
    return a[i] + (a[i + 1] - a[i]) * (x - i);
}
function windAt(p, alt) {
    const u = sample(p, p.u, alt);
    const v = sample(p, p.v, alt);
    return {
        speed: Math.hypot(u, v),
        dir: (Math.atan2(-u, -v) * 180 / Math.PI + 360) % 360
    };
}

/**
 * Lineární řešení chápeme podél proudnic: vzduch z výšky z₀ je v z₀ + η(x, z₀).
 * Nejnižší proudnice tak přesně kopíruje terén. Tady pole převedeme na skutečné výšky.
 * Bez toho by nad vysokým hřebenem vyšla fáze vlny posunutá.
 */ function buildScene(elev, n, prof, field, windDir) {
    const nl = field.levels.length;
    const { dz, ref } = prof;
    const nn = n * n;
    const w = field.w.map(()=>new Float32Array(nn));
    const disp = field.w.map(()=>new Float32Array(nn));
    const z = new Float64Array(nl);
    for(let q = 0; q < nn; q++){
        // co výpočtu u země chybí (průměr oblasti, vyhlazení, okraje), doplníme s útlumem do výšky
        const miss = elev[q] - ref - field.eta[0][q];
        for(let k = 0; k < nl; k++){
            const e = field.eta[k][q] + miss * Math.exp(-k * dz / 2500);
            z[k] = k * dz + Math.max(-1500, Math.min(2500, e));
            if (k && z[k] < z[k - 1] + 0.15 * dz) {
                z[k] = z[k - 1] + 0.15 * dz;
            }
            field.eta[k][q] = z[k] - k * dz;
        }
        let i = 0;
        for(let k = 0; k < nl; k++){
            const Z = k * dz;
            while(i < nl - 2 && z[i + 1] < Z){
                i++;
            }
            const t = Math.min(1, Math.max(0, (Z - z[i]) / (z[i + 1] - z[i])));
            w[k][q] = field.w[i][q] * (1 - t) + field.w[i + 1][q] * t;
            disp[k][q] = field.eta[i][q] * (1 - t) + field.eta[i + 1][q] * t;
        }
    }
    // Zpomalení na návětří je blokování, ne rotor. Rotor hledáme jen za vyšším terénem.
    const a = windDir * Math.PI / 180;
    const ux = Math.sin(a);
    const uy = -Math.cos(a);
    const rotor = field.rotor.map((r, q)=>{
        if (r <= 0.5) {
            return r;
        }
        const x = q % n;
        const y = Math.floor(q / n);
        for(let c = 1; c * field.dx < 30000; c++){
            const i = Math.round(x + ux * c);
            const j = Math.round(y + uy * c);
            if (i < 0 || j < 0 || i >= n || j >= n) {
                break;
            }
            if (elev[j * n + i] > elev[q] + 200) {
                return r;
            }
        }
        return 0;
    });
    return {
        n,
        elev,
        prof,
        field: {
            ...field,
            w,
            rotor
        },
        disp
    };
}
/** Nejvyšší výška, kterou zobrazujeme [m nad referencí] */ const OUT_LEVELS = Array.from({
    length: 51
}, (_, i)=>i);
/** Spodní index hladiny a váha pro nadmořskou výšku. */ function lev(s, alt) {
    const x = Math.min(s.field.levels.length - 1.001, Math.max(0, (alt - s.prof.ref) / s.prof.dz));
    const k = Math.floor(x);
    return [
        k,
        x - k
    ];
}
/** Vertikální rychlost ve výšce alt, pod terénem NaN. */ function wMap(s, alt) {
    const [k, t] = lev(s, alt);
    const A = s.field.w[k];
    const B = s.field.w[k + 1];
    return s.elev.map((e, q)=>e > alt ? NaN : A[q] * (1 - t) + B[q] * t);
}
/** Vznikne tu vlnový mrak? Vzduch vystoupal víc, než kolik chybělo do nasycení (asi 8 K/km). */ const saturated = (p, k, up)=>up > 0 && up > sample(p, p.spread, p.ref + k * p.dz - up) / 0.008;
const cloudy = (s, k, q)=>saturated(s.prof, k, s.disp[k][q]);
/** Kam až vynese téměř svislé stoupání z výšky alt při daném klesání kluzáku. */ function climbMap(s, alt, sink) {
    const nn = s.n * s.n;
    const top = new Float32Array(nn).fill(NaN);
    const cloud = new Uint8Array(nn);
    const nl = s.field.levels.length;
    const { ref, dz } = s.prof;
    const [k0, t0] = lev(s, alt);
    for(let q = 0; q < nn; q++){
        if (s.elev[q] > alt) {
            continue;
        }
        let prev = s.field.w[k0][q] * (1 - t0) + s.field.w[k0 + 1][q] * t0;
        if (prev <= sink) {
            continue;
        }
        let zPrev = Math.max(alt, ref);
        let z = zPrev;
        for(let k = k0 + 1; k < nl; k++){
            const zk = ref + k * dz;
            const w = s.field.w[k][q];
            if (w <= sink) {
                z = zPrev + (prev - sink) / (prev - w) * (zk - zPrev);
                break;
            }
            z = zk;
            if (cloudy(s, k, q)) {
                cloud[q] = 1;
                break;
            }
            prev = w;
            zPrev = zk;
        }
        if (z - alt >= 100) {
            top[q] = z;
        }
    }
    return {
        top,
        cloud
    };
}
/** Nejvyšší výška s dostatečným stoupáním kdekoli nad alt. */ function ceilingMap(s, alt, sink) {
    const nn = s.n * s.n;
    const top = new Float32Array(nn).fill(NaN);
    const cloud = new Uint8Array(nn);
    const { ref, dz } = s.prof;
    for(let q = 0; q < nn; q++){
        for(let k = s.field.levels.length - 1; k >= 0; k--){
            const z = ref + k * dz;
            if (z < alt || z < s.elev[q]) {
                break;
            }
            if (s.field.w[k][q] > sink) {
                top[q] = z;
                cloud[q] = cloudy(s, k, q) ? 1 : 0;
                break;
            }
        }
    }
    return {
        top,
        cloud
    };
}
const inner = (n, margin = 0.14)=>[
        Math.round(n * margin),
        Math.round(n * (1 - margin))
    ];
function diagnose(s) {
    const { prof: p, n } = s;
    const [a, b] = inner(n);
    const hs = [];
    let maxW = 0;
    let maxAlt = 0;
    let rot = 0;
    for(let j = a; j < b; j++){
        for(let i = a; i < b; i++){
            const q = j * n + i;
            // hřeben posuzujeme do 25 km od středu
            if (Math.hypot(i - n / 2, j - n / 2) * s.field.dx < 25000) {
                hs.push(s.elev[q]);
            }
            if (s.field.rotor[q] > 0.8) {
                rot++;
            }
        }
    }
    hs.sort((x, y)=>x - y);
    const ridge = hs[Math.floor(hs.length * 0.98)];
    for(let k = 1; k < s.field.levels.length; k++){
        const z = p.ref + k * p.dz;
        if (z < ridge) {
            continue;
        }
        const w = s.field.w[k];
        for(let j = a; j < b; j++){
            for(let i = a; i < b; i++){
                if (w[j * n + i] > maxW) {
                    maxW = w[j * n + i];
                    maxAlt = z;
                }
            }
        }
    }
    const wind = windAt(p, ridge);
    const e = wind.dir * Math.PI / 180;
    const along = (alt)=>Math.max(1, -sample(p, p.u, alt) * Math.sin(e) - sample(p, p.v, alt) * Math.cos(e));
    const l2 = (alt)=>{
        const U = along(alt);
        const Uzz = -sample(p, p.uzz, alt) * Math.sin(e) - sample(p, p.vzz, alt) * Math.cos(e);
        return sample(p, p.n2, alt) / (U * U) - Uzz / U;
    };
    const mean = (f, z0, z1)=>{
        let t = 0;
        let c = 0;
        for(let z = z0; z <= z1; z += p.dz){
            t += f(z);
            c++;
        }
        return t / c;
    };
    const N = Math.sqrt(mean((z)=>sample(p, p.n2, z), p.ref, ridge + 1500));
    const U = mean(along, ridge, ridge + 1500);
    return {
        ridge,
        wind,
        nonlin: N * (ridge - p.ref) / U,
        lambda: 2 * Math.PI * U / N / 1000,
        trapped: mean(l2, ridge, ridge + 1500) > 2 * mean(l2, ridge + 3000, ridge + 6000),
        maxW,
        maxAlt,
        rotorShare: rot / ((b - a) * (b - a))
    };
}
/** Bilineární hodnota pole v desetinné poloze. */ function bilinear(a, n, x, y) {
    const cx = Math.min(n - 1.001, Math.max(0, x));
    const cy = Math.min(n - 1.001, Math.max(0, y));
    const i = Math.floor(cx);
    const j = Math.floor(cy);
    const u = cx - i;
    const v = cy - j;
    const q = j * n + i;
    return (a[q] * (1 - u) + a[q + 1] * u) * (1 - v) + (a[q + n] * (1 - u) + a[q + n + 1] * u) * v;
}
function crossSection(s, x, y, dir, half = 45) {
    const { n, prof: p, field: f } = s;
    const a = dir * Math.PI / 180;
    // směr PO větru; řádky rostou k jihu
    const ex = -Math.sin(a);
    const ey = Math.cos(a);
    const cols = 181;
    const out = {
        dist: [],
        elev: [],
        rotor: [],
        w: [],
        eta: [],
        cloud: [],
        z: f.levels.map((k)=>p.ref + k * p.dz),
        ends: [
            [
                0,
                0
            ],
            [
                0,
                0
            ]
        ]
    };
    const [lo, hi] = [
        1,
        n - 2
    ];
    for(let c = 0; c < cols; c++){
        const d = -half + 2 * half * c / (cols - 1);
        const cx = x + ex * d * 1000 / f.dx;
        const cy = y + ey * d * 1000 / f.dx;
        if (cx < lo || cy < lo || cx > hi || cy > hi) {
            continue;
        }
        if (!out.dist.length) {
            out.ends[0] = [
                cx,
                cy
            ];
        }
        out.ends[1] = [
            cx,
            cy
        ];
        const eta = f.eta.map((e)=>bilinear(e, n, cx, cy));
        out.dist.push(d);
        out.elev.push(bilinear(s.elev, n, cx, cy));
        out.rotor.push(bilinear(f.rotor, n, cx, cy));
        out.w.push(f.w.map((e)=>bilinear(e, n, cx, cy)));
        out.eta.push(eta);
        out.cloud.push(s.disp.map((e, k)=>saturated(p, k, bilinear(e, n, cx, cy))));
    }
    return out;
}

const hex = (h)=>[
        1,
        3,
        5
    ].map((i)=>parseInt(h.slice(i, i + 2), 16));
const RED = [
    '#efefef',
    '#f6b9b0',
    '#ec7f76',
    '#dc3c3d',
    '#9c1f28'
].map(hex);
const BLUE = [
    '#efefef',
    '#b6d5f8',
    '#6aabf1',
    '#2370cd',
    '#0e3d7e'
].map(hex);
const ALT = [
    '#cce3fd',
    '#9dc8f7',
    '#6aabf1',
    '#338ced',
    '#2370cd',
    '#1757ac',
    '#0e3d7e'
].map(hex);
const ramp = (r, t)=>{
    const x = Math.min(0.9999, Math.max(0, t)) * (r.length - 1);
    const i = Math.floor(x);
    return [
        0,
        1,
        2
    ].map((c)=>r[i][c] + (r[i + 1][c] - r[i][c]) * (x - i));
};
const wColor = (w, max)=>ramp(w >= 0 ? RED : BLUE, Math.abs(w) / max);
const css = (c)=>`rgb(${c.map(Math.round).join(',')})`;
const gradient = (f)=>`linear-gradient(90deg,${Array.from({
        length: 9
    }, (_, i)=>css(f(i / 8))).join(',')})`;
const altColor = (t)=>ramp(ALT, t);
const wLegend = (t)=>wColor(2 * t - 1, 1);
/** Obrázek vnitřní části oblasti (okraje výpočtu se nezobrazují). */ function drawMap(layer, n) {
    const S = 4;
    const [a, b] = inner(n);
    const size = (b - a) * S;
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const ctx = c.getContext('2d');
    const img = ctx.createImageData(size, size);
    const put = (o, rgb, alpha)=>{
        img.data[o] = rgb[0];
        img.data[o + 1] = rgb[1];
        img.data[o + 2] = rgb[2];
        img.data[o + 3] = alpha;
    };
    for(let y = 0; y < size; y++){
        for(let x = 0; x < size; x++){
            // hodnota buňky platí v jejím středu na celočíselném indexu
            const gx = a + (x + 0.5) / S;
            const gy = a + (y + 0.5) / S;
            const o = (y * size + x) * 4;
            const near = Math.round(gy) * n + Math.round(gx);
            if (layer.kind === 'w') {
                const v = bilinear(layer.data, n, gx, gy);
                if (v !== v) {
                    put(o, [
                        90,
                        90,
                        90
                    ], 110);
                } else {
                    put(o, wColor(v, layer.max), Math.max(0, Math.min(205, (Math.abs(v) / layer.max - 0.03) * 420)));
                }
            } else if (layer.kind === 'climb') {
                const v = layer.data.top[near];
                if (v === v) {
                    const hatch = layer.data.cloud[near] && (x + y) % 8 < 2;
                    put(o, hatch ? [
                        20,
                        20,
                        20
                    ] : altColor((v - layer.lo) / (layer.hi - layer.lo)), 215);
                }
            } else {
                const v = bilinear(layer.data, n, gx, gy);
                if (v > 0.5) {
                    const strong = v > 1;
                    put(o, strong ? [
                        220,
                        60,
                        61
                    ] : [
                        251,
                        179,
                        21
                    ], strong && (x + y) % 8 < 2 ? 255 : 170);
                }
            }
        }
    }
    ctx.putImageData(img, 0, 0);
    return c;
}
function drawSection(cv, s, o) {
    const dpr = window.devicePixelRatio || 1;
    cv.width = o.width * dpr;
    cv.height = o.height * dpr;
    cv.style.width = `${o.width}px`;
    cv.style.height = `${o.height}px`;
    const ctx = cv.getContext('2d');
    ctx.scale(dpr, dpr);
    const L = 38;
    const B = 30;
    const T = 6;
    const R = 6;
    const pw = o.width - L - R;
    const ph = o.height - T - B;
    const d0 = s.dist[0];
    const d1 = s.dist[s.dist.length - 1];
    const x = (d)=>L + (d - d0) / (d1 - d0) * pw;
    const y = (z)=>T + (1 - (z - o.zMin) / (o.zMax - o.zMin)) * ph;
    const dAt = (px)=>d0 + (px - L) / pw * (d1 - d0);
    const zAt = (py)=>o.zMin + (1 - (py - T) / ph) * (o.zMax - o.zMin);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, o.width, o.height);
    // barevné pole w v rozlišení obrazovky / 2
    const bw = Math.ceil(pw / 2);
    const bh = Math.ceil(ph / 2);
    const buf = document.createElement('canvas');
    buf.width = bw;
    buf.height = bh;
    const bx = buf.getContext('2d');
    const img = bx.createImageData(bw, bh);
    const nz = s.z.length;
    const val = (a, cx, cz)=>{
        const i = Math.min(a.length - 2, Math.floor(cx));
        const k = Math.min(nz - 2, Math.max(0, Math.floor(cz)));
        const u = cx - i;
        const v = Math.max(0, cz - k);
        return (a[i][k] * (1 - u) + a[i + 1][k] * u) * (1 - v) + (a[i][k + 1] * (1 - u) + a[i + 1][k + 1] * u) * v;
    };
    for(let j = 0; j < bh; j++){
        const z = zAt(T + j * 2 + 1);
        const cz = (z - s.z[0]) / (s.z[1] - s.z[0]);
        for(let i = 0; i < bw; i++){
            const cx = i / Math.max(1, bw - 1) * (s.dist.length - 1.001);
            const p = (j * bw + i) * 4;
            const rgb = wColor(val(s.w, cx, cz), o.max);
            img.data[p] = rgb[0];
            img.data[p + 1] = rgb[1];
            img.data[p + 2] = rgb[2];
            img.data[p + 3] = 255;
        }
    }
    bx.putImageData(img, 0, 0);
    ctx.save();
    ctx.beginPath();
    ctx.rect(L, T, pw, ph);
    ctx.clip();
    ctx.drawImage(buf, L, T, pw, ph);
    // vlnové mraky: bílá plocha s šedým šrafováním
    const cw = pw / (s.dist.length - 1);
    const chh = Math.abs(y(s.z[1]) - y(s.z[0]));
    ctx.beginPath();
    s.cloud.forEach((col, i)=>col.forEach((on, k)=>{
            if (on) {
                ctx.rect(x(s.dist[i]) - cw / 2, y(s.z[k]) - chh / 2, cw + 0.5, chh + 0.5);
            }
        }));
    ctx.fillStyle = 'rgba(255,255,255,0.8)';
    ctx.fill();
    ctx.save();
    ctx.clip();
    ctx.strokeStyle = 'rgba(60,60,60,0.55)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for(let q = -o.height; q < o.width; q += 7){
        ctx.moveTo(q, o.height);
        ctx.lineTo(q + o.height, 0);
    }
    ctx.stroke();
    ctx.restore();
    // proudnice
    ctx.strokeStyle = 'rgba(25,25,25,0.55)';
    ctx.lineWidth = 1;
    const every = Math.max(2, Math.round((o.zMax - o.zMin) / 12 / (s.z[1] - s.z[0])));
    for(let k = 1; k < nz; k += every){
        ctx.beginPath();
        s.dist.forEach((d, i)=>{
            const py = y(s.z[k] + s.eta[i][k]);
            if (i) {
                ctx.lineTo(x(d), py);
            } else {
                ctx.moveTo(x(d), py);
            }
        });
        ctx.stroke();
    }
    // terén
    ctx.beginPath();
    ctx.moveTo(L, T + ph);
    s.dist.forEach((d, i)=>ctx.lineTo(x(d), y(s.elev[i])));
    ctx.lineTo(L + pw, T + ph);
    ctx.closePath();
    ctx.fillStyle = '#4a4a46';
    ctx.fill();
    // riziko rotoru: pruh nad terénem
    s.dist.forEach((d, i)=>{
        if (s.rotor[i] > 0.5) {
            ctx.fillStyle = s.rotor[i] > 1 ? '#dc3c3d' : '#fbb315';
            ctx.fillRect(x(d) - cw / 2, y(s.elev[i]) - 5, cw + 0.5, 5);
        }
    });
    // zvolená výška a bod
    ctx.strokeStyle = '#191919';
    ctx.setLineDash([
        5,
        4
    ]);
    ctx.beginPath();
    ctx.moveTo(L, y(o.alt));
    ctx.lineTo(L + pw, y(o.alt));
    ctx.moveTo(x(0), T);
    ctx.lineTo(x(0), T + ph);
    ctx.stroke();
    ctx.restore();
    ctx.fillStyle = '#4a4a46';
    ctx.font = '11px sans-serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    const dz = o.zMax - o.zMin > 6000 ? 2000 : 1000;
    for(let z = Math.ceil(o.zMin / dz) * dz; z <= o.zMax; z += dz){
        ctx.fillText(`${z / 1000} km`, L - 4, Math.max(T + 5, y(z)));
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    for(let d = Math.ceil(d0 / 20) * 20; d <= d1; d += 20){
        ctx.fillText(d === 0 ? 'bod' : `${d > 0 ? '+' : '−'}${Math.abs(d)}`, x(d), T + ph + 3);
    }
    ctx.textAlign = 'left';
    ctx.fillText('návětří', L, T + ph + 16);
    ctx.textAlign = 'right';
    ctx.fillText('km po větru →', L + pw, T + ph + 16);
    return {
        x,
        y,
        dAt,
        zAt
    };
}

/** Terén z otevřených dlaždic Terrain Tiles (AWS Open Data, formát Terrarium). */ const URL_ = 'https://s3.amazonaws.com/elevation-tiles-prod/terrarium';
const EARTH = 40075016.686;
const toWorld = (lat, lon)=>{
    const s = Math.sin(lat * Math.PI / 180);
    return [
        (lon + 180) / 360,
        0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)
    ];
};
const fromWorld = (x, y)=>({
        lon: x * 360 - 180,
        lat: Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) * 180 / Math.PI
    });
function makeGrid(lat, lon, n, dx) {
    const step = dx / (EARTH * Math.cos(lat * Math.PI / 180));
    const [x, y] = toWorld(lat, lon);
    return {
        n,
        dx,
        lat,
        lon,
        step,
        x0: x - n / 2 * step,
        y0: y - n / 2 * step
    };
}
/** Poloha bodu v síti (desetinné indexy sloupce a řádku). */ const toCell = (g, lat, lon)=>{
    const [x, y] = toWorld(lat, lon);
    return [
        (x - g.x0) / g.step,
        (y - g.y0) / g.step
    ];
};
const fromCell = (g, i, j)=>fromWorld(g.x0 + i * g.step, g.y0 + j * g.step);
const loadTile = (z, x, y)=>new Promise((resolve, reject)=>{
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = ()=>{
            const c = document.createElement('canvas');
            c.width = c.height = 256;
            const ctx = c.getContext('2d', {
                willReadFrequently: true
            });
            if (!ctx) {
                reject(new Error('Prohlížeč nedovolil načíst terén.'));
                return;
            }
            ctx.drawImage(img, 0, 0);
            resolve(ctx.getImageData(0, 0, 256, 256).data);
        };
        img.onerror = ()=>reject(new Error('Nepodařilo se stáhnout terén. Zkuste to znovu.'));
        img.src = `${URL_}/${z}/${x}/${y}.png`;
    });
/** Průměrná výška [m n. m.] v každé buňce sítě. Moře má výšku 0. */ async function loadTerrain(g) {
    const z = Math.min(12, Math.max(4, Math.ceil(Math.log2(1 / (g.step * 0.65 * 256)))));
    const px = 256 * 2 ** z;
    const max = 2 ** z;
    const tx0 = Math.floor(g.x0 * px / 256);
    const ty0 = Math.max(0, Math.floor(g.y0 * px / 256));
    const tx1 = Math.floor((g.x0 + g.n * g.step) * px / 256);
    const ty1 = Math.min(max - 1, Math.floor((g.y0 + g.n * g.step) * px / 256));
    const jobs = [];
    for(let y = ty0; y <= ty1; y++){
        for(let x = tx0; x <= tx1; x++){
            jobs.push(loadTile(z, (x % max + max) % max, y).then((d)=>[
                    `${x}/${y}`,
                    d
                ]));
        }
    }
    const tiles = new Map(await Promise.all(jobs));
    const at = (X, Y)=>{
        const tx = Math.floor(X / 256);
        const ty = Math.floor(Y / 256);
        const t = tiles.get(`${tx}/${ty}`);
        if (!t) {
            return 0;
        }
        const o = ((Y - ty * 256) * 256 + (X - tx * 256)) * 4;
        return Math.max(0, t[o] * 256 + t[o + 1] + t[o + 2] / 256 - 32768);
    };
    const cell = g.step * px;
    const s = Math.max(2, Math.round(cell));
    const out = new Float32Array(g.n * g.n);
    for(let j = 0; j < g.n; j++){
        for(let i = 0; i < g.n; i++){
            let sum = 0;
            for(let b = 0; b < s; b++){
                for(let a = 0; a < s; a++){
                    sum += at(Math.floor(g.x0 * px + (i + (a + 0.5) / s - 0.5) * cell), Math.floor(g.y0 * px + (j + (b + 0.5) / s - 0.5) * cell));
                }
            }
            out[j * g.n + i] = sum / (s * s);
        }
    }
    return out;
}
/** Referenční hladina: spodní desetina výšek, tedy zhruba okolní nížina. */ function referenceHeight(elev) {
    const s = Float32Array.from(elev).sort();
    return Math.round(s[Math.floor(s.length * 0.1)]);
}
/** Výška nad referencí s plynulým zeslabením k okrajům, aby se výpočet na krajích nelámal. */ function taper(elev, n, ref) {
    const edge = n * 0.12;
    const f = (i)=>{
        const d = Math.min(i, n - 1 - i) / edge;
        return d >= 1 ? 1 : 0.5 - 0.5 * Math.cos(Math.PI * d);
    };
    return elev.map((e, q)=>Math.max(0, e - ref) * f(q % n) * f(Math.floor(q / n)));
}
/** Zhrubí síť 2 × 2 (pro rychlý výpočet časové řady). */ function halve(a, n) {
    const m = n / 2;
    const out = new Float32Array(m * m);
    for(let j = 0; j < m; j++){
        for(let i = 0; i < m; i++){
            const q = 2 * j * n + 2 * i;
            out[j * m + i] = (a[q] + a[q + 1] + a[q + n] + a[q + n + 1]) / 4;
        }
    }
    return out;
}

/** 3D stoupání pro Google Earth: vodorovné pásy po 1 000 m, kde w překračuje práh. */ function buildKml(s, g, sink, title) {
    const esc = (t)=>t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
    const [a, b] = inner(s.n);
    const bins = [
        0,
        1,
        2,
        3,
        5
    ].map((d)=>sink + d);
    const styles = bins.map((v, i)=>{
        const [r, gg, bl] = css(wColor(v + 1, 6)).match(/\d+/g).map((q)=>Number(q).toString(16).padStart(2, '0'));
        return `<Style id="s${i}"><LineStyle><width>0</width></LineStyle><PolyStyle><color>99${bl}${gg}${r}</color><outline>0</outline></PolyStyle></Style>`;
    }).join('');
    const cls = (w)=>{
        let c = -1;
        bins.forEach((v, i)=>{
            if (w > v) {
                c = i;
            }
        });
        return c;
    };
    const top = s.prof.ref + (s.field.levels.length - 1) * s.prof.dz;
    const folders = [];
    for(let alt = Math.ceil((s.prof.ref + 500) / 1000) * 1000; alt <= top; alt += 1000){
        const w = wMap(s, alt);
        const polys = [];
        for(let j = a; j < b; j += 2){
            let start = a;
            let cur = -1;
            for(let i = a; i <= b; i += 2){
                const c = i < b ? cls(w[j * s.n + i]) : -1;
                if (c === cur) {
                    continue;
                }
                if (cur >= 0) {
                    const P = [
                        [
                            start,
                            j
                        ],
                        [
                            i,
                            j
                        ],
                        [
                            i,
                            j + 2
                        ],
                        [
                            start,
                            j + 2
                        ],
                        [
                            start,
                            j
                        ]
                    ].map(([x, y])=>fromCell(g, x - 1, y - 1)).map((p)=>`${p.lon.toFixed(4)},${p.lat.toFixed(4)},${alt}`).join(' ');
                    polys.push(`<Placemark><styleUrl>#s${cur}</styleUrl><Polygon><altitudeMode>absolute</altitudeMode><outerBoundaryIs><LinearRing><coordinates>${P}</coordinates></LinearRing></outerBoundaryIs></Polygon></Placemark>`);
                }
                cur = c;
                start = i;
            }
        }
        if (polys.length) {
            folders.push(`<Folder><name>${alt} m</name>${polys.join('')}</Folder>`);
        }
    }
    return `<?xml version="1.0" encoding="UTF-8"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>${esc(title)}</name>${styles}${folders.join('')}</Document></kml>`;
}

/** Komplexní 2D FFT (radix-2) na místě. inverse = true dělí N². */ class FFT2 {
    n;
    cos;
    sin;
    rev;
    br;
    bi;
    constructor(n){
        this.n = n;
        if (n < 2 || n & n - 1) {
            throw new Error('Velikost FFT musí být mocnina 2');
        }
        this.cos = new Float64Array(n / 2);
        this.sin = new Float64Array(n / 2);
        for(let i = 0; i < n / 2; i++){
            this.cos[i] = Math.cos(2 * Math.PI * i / n);
            this.sin[i] = Math.sin(2 * Math.PI * i / n);
        }
        this.rev = new Uint32Array(n);
        const bits = Math.log2(n);
        for(let i = 0; i < n; i++){
            let r = 0;
            for(let b = 0; b < bits; b++){
                r |= (i >> b & 1) << bits - 1 - b;
            }
            this.rev[i] = r;
        }
        this.br = new Float64Array(n);
        this.bi = new Float64Array(n);
    }
    line(sign) {
        const { n, br, bi, cos, sin } = this;
        for(let size = 2; size <= n; size <<= 1){
            const half = size >> 1;
            const step = n / size;
            for(let s = 0; s < n; s += size){
                for(let j = 0, t = 0; j < half; j++, t += step){
                    const wr = cos[t];
                    const wi = sign * sin[t];
                    const a = s + j;
                    const b = a + half;
                    const xr = br[b] * wr - bi[b] * wi;
                    const xi = br[b] * wi + bi[b] * wr;
                    br[b] = br[a] - xr;
                    bi[b] = bi[a] - xi;
                    br[a] += xr;
                    bi[a] += xi;
                }
            }
        }
    }
    transform(re, im, inverse = false) {
        const { n, rev, br, bi } = this;
        const sign = inverse ? 1 : -1;
        const scale = inverse ? 1 / n : 1;
        for(let pass = 0; pass < 2; pass++){
            const stride = pass === 0 ? 1 : n;
            const next = pass === 0 ? n : 1;
            for(let r = 0; r < n; r++){
                const o = r * next;
                for(let i = 0; i < n; i++){
                    br[rev[i]] = re[o + i * stride];
                    bi[rev[i]] = im[o + i * stride];
                }
                this.line(sign);
                for(let i = 0; i < n; i++){
                    re[o + i * stride] = br[i] * scale;
                    im[o + i * stride] = bi[i] * scale;
                }
            }
        }
    }
}

/** tření [1/s]: vlnový vlak zeslábne na třetinu asi za 80 minut unášení větrem */ const EPS = 2e-4;
const H_RHO = 8500;
function solveWaves(h, n, dx, prof, levels, withRotor = true, friction = EPS) {
    const nn = n * n;
    const { nz, dz } = prof;
    const fft = new FFT2(n);
    const hr = Float64Array.from(h);
    const hi = new Float64Array(nn);
    fft.transform(hr, hi);
    const nl = levels.length;
    const spec = new Float32Array(nl * nn * 2);
    const rotLv = withRotor ? [
        0,
        2,
        4,
        6
    ] : [];
    const rotSpec = rotLv.map(()=>new Float32Array(nn * 2));
    // vrstvy řešíme shora dolů, pracovní pole pro jednu K
    const wr = new Float64Array(nz);
    const wi = new Float64Array(nz);
    const dr = new Float64Array(nz);
    const di = new Float64Array(nz);
    const lg = new Float64Array(nz);
    const eps = Float64Array.from({
        length: nz
    }, (_, k)=>{
        const s = Math.max(0, (k * dz - 12000) / 2000);
        return friction * (1 + 2 * s * s);
    });
    const dk = 2 * Math.PI / (n * dx);
    const speed = Float64Array.from({
        length: nz
    }, (_, k)=>Math.max(1, Math.hypot(prof.u[k], prof.v[k])));
    for(let j = 0; j < n; j++){
        if (j === n / 2) {
            continue;
        }
        const l = (j < n / 2 ? j : j - n) * dk;
        for(let i = 0; i < n / 2; i++){
            if (i === 0 && (j === 0 || j > n / 2)) {
                continue;
            }
            const k = i * dk;
            const K2 = k * k + l * l;
            const K = Math.sqrt(K2);
            const filt = Math.exp(-Math.pow(K * dx / 1.6, 4));
            if (filt < 1e-3) {
                continue;
            }
            const q = j * n + i;
            const mAt = (z)=>{
                const s = k * prof.u[z] - l * prof.v[z];
                const szz = k * prof.uzz[z] - l * prof.vzz[z];
                const e = eps[z];
                // 1/σc, σc = s − ie
                const d = s * s + e * e;
                const ar = s / d;
                const ai = e / d;
                const Nk = prof.n2[z] * K2;
                const re = Nk * (ar * ar - ai * ai) - szz * ar - K2;
                const im = Nk * 2 * ar * ai - szz * ai;
                // odmocnina s kladnou imaginární částí = útlum směrem vzhůru
                const mod = Math.hypot(re, im);
                const mi = Math.sqrt(Math.max(1e-20, (mod - re) / 2));
                return [
                    im / (2 * mi),
                    mi
                ];
            };
            let top = nz - 1;
            let [mr, mi] = mAt(top);
            wr[top] = 1;
            wi[top] = 0;
            dr[top] = -mi;
            di[top] = mr;
            lg[top] = 0;
            for(let z = top - 1; z >= 0; z--){
                [mr, mi] = mAt(z);
                const a = mr * dz;
                const b = Math.min(40, mi * dz);
                const ch = Math.cosh(b);
                const sh = Math.sinh(b);
                const cr = Math.cos(a) * ch;
                const ci = -Math.sin(a) * sh;
                const sr = Math.sin(a) * ch;
                const si = Math.cos(a) * sh;
                // sin(md)/m
                const m2 = mr * mr + mi * mi;
                const tr = (sr * mr + si * mi) / m2;
                const ti = (si * mr - sr * mi) / m2;
                // m·sin(md)
                const pr = sr * mr - si * mi;
                const pi = sr * mi + si * mr;
                const Wr = wr[z + 1];
                const Wi = wi[z + 1];
                const Dr = dr[z + 1];
                const Di = di[z + 1];
                let a1 = cr * Wr - ci * Wi - (tr * Dr - ti * Di);
                let a2 = cr * Wi + ci * Wr - (tr * Di + ti * Dr);
                let b1 = pr * Wr - pi * Wi + cr * Dr - ci * Di;
                let b2 = pr * Wi + pi * Wr + cr * Di + ci * Dr;
                const mag = Math.abs(a1) + Math.abs(a2) + (Math.abs(b1) + Math.abs(b2)) / K;
                lg[z] = lg[z + 1];
                if (mag > 1e30) {
                    a1 /= mag;
                    a2 /= mag;
                    b1 /= mag;
                    b2 /= mag;
                    lg[z] += Math.log(mag);
                }
                wr[z] = a1;
                wi[z] = a2;
                dr[z] = b1;
                di[z] = b2;
            }
            // měřítko: w(0) = i σc ĥ = (ε + i σ0) ĥ, takže η(0) = h přesně
            const s0 = (k * prof.u[0] - l * prof.v[0]) * filt;
            const e0 = eps[0] * filt;
            const bw = e0 * hr[q] - s0 * hi[q];
            const bi = e0 * hi[q] + s0 * hr[q];
            const den = wr[0] * wr[0] + wi[0] * wi[0];
            if (!(den > 0)) {
                continue;
            }
            const gr = (bw * wr[0] + bi * wi[0]) / den;
            const gi = (bi * wr[0] - bw * wi[0]) / den;
            for(let o = 0; o < nl; o++){
                const z = levels[o];
                const f = Math.exp(lg[z] - lg[0] + z * dz / (2 * H_RHO));
                const p = (o * nn + q) * 2;
                spec[p] = f * (gr * wr[z] - gi * wi[z]);
                spec[p + 1] = f * (gr * wi[z] + gi * wr[z]);
            }
            for(let o = 0; o < rotLv.length; o++){
                const z = rotLv[o];
                const f = Math.exp(lg[z] - lg[0]);
                const xr = f * (gr * dr[z] - gi * di[z]);
                const xi = f * (gr * di[z] + gi * dr[z]);
                // u' ve směru větru = i (K·e)/K² ∂w/∂z, dělené rychlostí větru
                const c = (k * prof.u[z] - l * prof.v[z]) / (speed[z] * speed[z] * K2);
                rotSpec[o][q * 2] = -c * xi;
                rotSpec[o][q * 2 + 1] = c * xr;
            }
        }
    }
    const mirror = (q)=>{
        const i = q % n;
        const j = (q - i) / n;
        return (n - j) % n * n + (n - i) % n;
    };
    const re = new Float64Array(nn);
    const im = new Float64Array(nn);
    /** Dvě reálná pole A, B jednou transformací: A + iB */ const pair = (get)=>{
        re.fill(0);
        im.fill(0);
        for(let j = 0; j < n; j++){
            for(let i = 0; i < n / 2; i++){
                const q = j * n + i;
                const [ar, ai, br, bi] = get(q, i, j);
                if (ar === 0 && ai === 0 && br === 0 && bi === 0) {
                    continue;
                }
                re[q] += ar - bi;
                im[q] += ai + br;
                const m = mirror(q);
                re[m] += ar + bi;
                im[m] += -ai + br;
            }
        }
        fft.transform(re, im, true);
    // transform dělí n v každém směru, tedy celkem n²
    };
    const w = [];
    const eta = [];
    for(let o = 0; o < nl; o++){
        const z = levels[o];
        const e = eps[z];
        pair((q, i, j)=>{
            const p = (o * nn + q) * 2;
            const a = spec[p];
            const b = spec[p + 1];
            const s = i * dk * prof.u[z] - (j < n / 2 ? j : j - n) * dk * prof.v[z];
            // η = w / (i σc) = w / (e + i s)
            const d = s * s + e * e;
            return [
                a,
                b,
                (a * e + b * s) / d,
                (b * e - a * s) / d
            ];
        });
        w.push(Float32Array.from(re));
        eta.push(Float32Array.from(im));
    }
    const rotor = new Float32Array(nn);
    for(let o = 0; o < rotLv.length; o += 2){
        const A = rotSpec[o];
        const B = rotSpec[o + 1];
        pair((q)=>[
                A[q * 2],
                A[q * 2 + 1],
                B[q * 2],
                B[q * 2 + 1]
            ]);
        for(let q = 0; q < nn; q++){
            rotor[q] = Math.max(rotor[q], -re[q], -im[q]);
        }
    }
    return {
        n,
        dx,
        levels,
        w,
        eta,
        rotor
    };
}

/* src/plugin.svelte generated by Svelte v4.2.20 */

function add_css(target) {
	append_styles(target, "svelte-cqfgr9", ".hint.svelte-cqfgr9.svelte-cqfgr9{font-size:12px;line-height:1.5;opacity:0.8;margin:6px 0 10px}.foot.svelte-cqfgr9.svelte-cqfgr9{margin-top:18px}.row.svelte-cqfgr9.svelte-cqfgr9{display:flex;gap:14px;margin-bottom:10px}.row.svelte-cqfgr9 label.svelte-cqfgr9{flex:1;min-width:0;font-size:12px}.row.svelte-cqfgr9 select.svelte-cqfgr9,.row.svelte-cqfgr9 input.svelte-cqfgr9{display:block;width:100%;margin-top:4px}.row.svelte-cqfgr9 select.svelte-cqfgr9{padding:5px;color:#191919;background:#fff;border:0;border-radius:4px}.buttons.svelte-cqfgr9.svelte-cqfgr9{flex-wrap:wrap;margin-top:14px}.buttons.svelte-cqfgr9 button.svelte-cqfgr9{cursor:pointer}h3.svelte-cqfgr9.svelte-cqfgr9{font-size:15px;margin:18px 0 6px}.note.svelte-cqfgr9.svelte-cqfgr9{padding:8px 10px;border-radius:4px;background:rgba(255, 255, 255, 0.14);font-size:13px}.note--bad.svelte-cqfgr9.svelte-cqfgr9{background:#9c1f28;color:#fff}.when.svelte-cqfgr9.svelte-cqfgr9{margin:8px 0 4px;font-size:13px}.legend.svelte-cqfgr9.svelte-cqfgr9{display:flex;align-items:center;gap:7px;font-size:12px}.legend.svelte-cqfgr9 i.svelte-cqfgr9{flex:1;height:10px;border-radius:3px}.legend.svelte-cqfgr9 b.svelte-cqfgr9{width:14px;height:14px;border-radius:3px}.legend.svelte-cqfgr9 .hatch.svelte-cqfgr9{background:repeating-linear-gradient(135deg, #191919 0 2px, #6aabf1 2px 6px)}.section.svelte-cqfgr9.svelte-cqfgr9{width:100%}canvas.svelte-cqfgr9.svelte-cqfgr9{display:block;border-radius:4px;cursor:crosshair}.tip.svelte-cqfgr9.svelte-cqfgr9{font-size:12px;min-height:18px;margin-top:4px;font-variant-numeric:tabular-nums}ul.svelte-cqfgr9.svelte-cqfgr9{margin:0;padding-left:18px;font-size:13px;line-height:1.55}.warn.svelte-cqfgr9.svelte-cqfgr9{font-weight:bold}.bars.svelte-cqfgr9.svelte-cqfgr9{display:flex;align-items:flex-end;gap:2px;height:68px}.bars.svelte-cqfgr9 button.svelte-cqfgr9{flex:1;height:100%;padding:0;border:0;background:none;cursor:pointer;display:flex;align-items:flex-end}.bars.svelte-cqfgr9 span.svelte-cqfgr9{display:block;width:100%;background:#6aabf1;border-radius:4px 4px 0 0}.bars.svelte-cqfgr9 button:hover span.svelte-cqfgr9{background:#cce3fd}.bars.svelte-cqfgr9 .now span.svelte-cqfgr9{background:#fbb315}.axis.svelte-cqfgr9.svelte-cqfgr9{display:flex;justify-content:space-between;font-size:11px;opacity:0.8;margin-top:4px}summary.svelte-cqfgr9.svelte-cqfgr9{cursor:pointer;font-size:13px;margin-top:10px}table.svelte-cqfgr9.svelte-cqfgr9{width:100%;font-size:12px;font-variant-numeric:tabular-nums;border-collapse:collapse}th.svelte-cqfgr9.svelte-cqfgr9,td.svelte-cqfgr9.svelte-cqfgr9{text-align:right;padding:3px 4px}");
}

function get_each_context(ctx, list, i) {
	const child_ctx = ctx.slice();
	child_ctx[72] = list[i];
	return child_ctx;
}

function get_each_context_1(ctx, list, i) {
	const child_ctx = ctx.slice();
	child_ctx[75] = list[i];
	return child_ctx;
}

function get_each_context_2(ctx, list, i) {
	const child_ctx = ctx.slice();
	child_ctx[78] = list[i][0];
	child_ctx[79] = list[i][1];
	return child_ctx;
}

function get_each_context_3(ctx, list, i) {
	const child_ctx = ctx.slice();
	child_ctx[78] = list[i][0];
	child_ctx[79] = list[i][1];
	return child_ctx;
}

// (18:16) {#each MODELS as [id, label]}
function create_each_block_3(ctx) {
	let option;
	let t_value = /*label*/ ctx[79] + "";
	let t;

	return {
		c() {
			option = element("option");
			t = text(t_value);
			option.__value = /*id*/ ctx[78];
			set_input_value(option, option.__value);
		},
		m(target, anchor) {
			insert(target, option, anchor);
			append(option, t);
		},
		p: noop,
		d(detaching) {
			if (detaching) {
				detach(option);
			}
		}
	};
}

// (24:16) {#each LAYERS as [id, label]}
function create_each_block_2(ctx) {
	let option;
	let t_value = /*label*/ ctx[79] + "";
	let t;

	return {
		c() {
			option = element("option");
			t = text(t_value);
			option.__value = /*id*/ ctx[78];
			set_input_value(option, option.__value);
		},
		m(target, anchor) {
			insert(target, option, anchor);
			append(option, t);
		},
		p: noop,
		d(detaching) {
			if (detaching) {
				detach(option);
			}
		}
	};
}

// (39:4) {#if busy}
function create_if_block_8(ctx) {
	let p;
	let t;

	return {
		c() {
			p = element("p");
			t = text(/*busy*/ ctx[11]);
			attr(p, "class", "note svelte-cqfgr9");
			attr(p, "role", "status");
		},
		m(target, anchor) {
			insert(target, p, anchor);
			append(p, t);
		},
		p(ctx, dirty) {
			if (dirty[0] & /*busy*/ 2048) set_data(t, /*busy*/ ctx[11]);
		},
		d(detaching) {
			if (detaching) {
				detach(p);
			}
		}
	};
}

// (40:4) {#if error}
function create_if_block_7(ctx) {
	let p;
	let t;

	return {
		c() {
			p = element("p");
			t = text(/*error*/ ctx[12]);
			attr(p, "class", "note note--bad svelte-cqfgr9");
			attr(p, "role", "alert");
		},
		m(target, anchor) {
			insert(target, p, anchor);
			append(p, t);
		},
		p(ctx, dirty) {
			if (dirty[0] & /*error*/ 4096) set_data(t, /*error*/ ctx[12]);
		},
		d(detaching) {
			if (detaching) {
				detach(p);
			}
		}
	};
}

// (42:4) {#if scene && diag}
function create_if_block(ctx) {
	let p0;
	let b0;
	let t0;
	let t1;
	let t2;
	let t3;
	let div0;
	let t4;
	let h30;
	let t6;
	let div2;
	let canvas_1;
	let t7;
	let div1;
	let t8_value = (/*tip*/ ctx[16] || 'Najeďte myší na řez a uvidíte hodnoty.') + "";
	let t8;
	let div2_resize_listener;
	let t9;
	let p1;
	let t11;
	let h31;
	let t13;
	let ul;
	let li0;
	let t14;
	let t15_value = Math.round(/*diag*/ ctx[15].ridge) + "";
	let t15;
	let t16;
	let b1;
	let t17_value = Math.round(/*diag*/ ctx[15].wind.speed * 3.6) + "";
	let t17;
	let t18;
	let t19;
	let t20_value = Math.round(/*diag*/ ctx[15].wind.dir) + "";
	let t20;
	let t21;

	let t22_value = (/*diag*/ ctx[15].wind.speed < 7
	? '. Na použitelnou vlnu spíš slabý.'
	: '.') + "";

	let t22;
	let t23;
	let li1;
	let t24;
	let b2;
	let t25_value = /*num*/ ctx[26](/*diag*/ ctx[15].maxW) + "";
	let t25;
	let t26;
	let t27;
	let t28_value = /*diag*/ ctx[15].maxAlt + "";
	let t28;
	let t29;
	let t30;
	let li2;

	let t31_value = (/*diag*/ ctx[15].trapped
	? 'Vítr a stabilita s výškou přejí zachyceným vlnám: čekejte řadu vln za hřebenem.'
	: 'Vlna se spíš šíří vzhůru: nejsilnější bude přímo nad hřebenem a těsně za ním.') + "";

	let t31;
	let t32;
	let t33_value = Math.round(/*diag*/ ctx[15].lambda) + "";
	let t33;
	let t34;
	let t35;
	let t36;
	let t37;
	let t38;
	let h32;
	let t40;
	let t41;
	let details;
	let summary;
	let t43;
	let table_1;
	let thead;
	let t50;
	let tbody;
	let t51;
	let div3;
	let button0;
	let t53;
	let button1;
	let mounted;
	let dispose;

	function select_block_type(ctx, dirty) {
		if (/*layer*/ ctx[8] === 'w') return create_if_block_5;
		if (/*layer*/ ctx[8] === 'rotor') return create_if_block_6;
		return create_else_block_1;
	}

	let current_block_type = select_block_type(ctx);
	let if_block0 = current_block_type(ctx);
	let if_block1 = /*diag*/ ctx[15].nonlin > 1 && create_if_block_4(ctx);
	let if_block2 = /*diag*/ ctx[15].rotorShare > 0.002 && create_if_block_3();
	let if_block3 = /*scene*/ ctx[14].prof.topData < 7000 && create_if_block_2(ctx);

	function select_block_type_1(ctx, dirty) {
		if (/*series*/ ctx[5].length) return create_if_block_1;
		return create_else_block;
	}

	let current_block_type_1 = select_block_type_1(ctx);
	let if_block4 = current_block_type_1(ctx);
	let each_value = ensure_array_like(/*table*/ ctx[18]);
	let each_blocks = [];

	for (let i = 0; i < each_value.length; i += 1) {
		each_blocks[i] = create_each_block(get_each_context(ctx, each_value, i));
	}

	return {
		c() {
			p0 = element("p");
			b0 = element("b");
			t0 = text(/*timeLabel*/ ctx[20]);
			t1 = text(" · ");
			t2 = text(/*modelLabel*/ ctx[17]);
			t3 = space();
			div0 = element("div");
			if_block0.c();
			t4 = space();
			h30 = element("h3");
			h30.textContent = "Řez po větru";
			t6 = space();
			div2 = element("div");
			canvas_1 = element("canvas");
			t7 = space();
			div1 = element("div");
			t8 = text(t8_value);
			t9 = space();
			p1 = element("p");
			p1.textContent = "Červená stoupá, modrá klesá. Šrafovaně vlnový mrak. Pruh nad terénem: žlutá a červená = riziko\n            rotoru. Čáry jsou proudnice.";
			t11 = space();
			h31 = element("h3");
			h31.textContent = "Co to znamená";
			t13 = space();
			ul = element("ul");
			li0 = element("li");
			t14 = text("Vítr ve výšce hřebenů (");
			t15 = text(t15_value);
			t16 = text(" m): ");
			b1 = element("b");
			t17 = text(t17_value);
			t18 = text(" km/h");
			t19 = text("\n                od ");
			t20 = text(t20_value);
			t21 = text("°");
			t22 = text(t22_value);
			t23 = space();
			li1 = element("li");
			t24 = text("Nejsilnější stoupání v oblasti: ");
			b2 = element("b");
			t25 = text(t25_value);
			t26 = text(" m/s");
			t27 = text(" v ");
			t28 = text(t28_value);
			t29 = text(" m.");
			t30 = space();
			li2 = element("li");
			t31 = text(t31_value);
			t32 = text("\n                Přirozená délka vlny je asi ");
			t33 = text(t33_value);
			t34 = text(" km.");
			t35 = space();
			if (if_block1) if_block1.c();
			t36 = space();
			if (if_block2) if_block2.c();
			t37 = space();
			if (if_block3) if_block3.c();
			t38 = space();
			h32 = element("h3");
			h32.textContent = "Vývoj v čase";
			t40 = space();
			if_block4.c();
			t41 = space();
			details = element("details");
			summary = element("summary");
			summary.textContent = "Tabulka hodnot v bodě";
			t43 = space();
			table_1 = element("table");
			thead = element("thead");
			thead.innerHTML = `<tr><th class="svelte-cqfgr9">Výška</th><th class="svelte-cqfgr9">Vítr</th><th class="svelte-cqfgr9">Směr</th><th class="svelte-cqfgr9">w</th><th class="svelte-cqfgr9">N</th><th class="svelte-cqfgr9">T−Td</th></tr>`;
			t50 = space();
			tbody = element("tbody");

			for (let i = 0; i < each_blocks.length; i += 1) {
				each_blocks[i].c();
			}

			t51 = space();
			div3 = element("div");
			button0 = element("button");
			button0.textContent = "Spočítat oblast kolem bodu";
			t53 = space();
			button1 = element("button");
			button1.textContent = "Stáhnout KML pro Google Earth";
			attr(p0, "class", "when svelte-cqfgr9");
			attr(div0, "class", "legend svelte-cqfgr9");
			attr(h30, "class", "svelte-cqfgr9");
			attr(canvas_1, "class", "svelte-cqfgr9");
			attr(div1, "class", "tip svelte-cqfgr9");
			attr(div2, "class", "section svelte-cqfgr9");
			add_render_callback(() => /*div2_elementresize_handler*/ ctx[46].call(div2));
			attr(p1, "class", "hint svelte-cqfgr9");
			attr(h31, "class", "svelte-cqfgr9");
			attr(ul, "class", "svelte-cqfgr9");
			attr(h32, "class", "svelte-cqfgr9");
			attr(summary, "class", "svelte-cqfgr9");
			attr(table_1, "class", "svelte-cqfgr9");
			attr(button0, "class", "button svelte-cqfgr9");
			attr(button1, "class", "button svelte-cqfgr9");
			attr(div3, "class", "row buttons svelte-cqfgr9");
		},
		m(target, anchor) {
			insert(target, p0, anchor);
			append(p0, b0);
			append(b0, t0);
			append(p0, t1);
			append(p0, t2);
			insert(target, t3, anchor);
			insert(target, div0, anchor);
			if_block0.m(div0, null);
			insert(target, t4, anchor);
			insert(target, h30, anchor);
			insert(target, t6, anchor);
			insert(target, div2, anchor);
			append(div2, canvas_1);
			/*canvas_1_binding*/ ctx[44](canvas_1);
			append(div2, t7);
			append(div2, div1);
			append(div1, t8);
			div2_resize_listener = add_iframe_resize_listener(div2, /*div2_elementresize_handler*/ ctx[46].bind(div2));
			insert(target, t9, anchor);
			insert(target, p1, anchor);
			insert(target, t11, anchor);
			insert(target, h31, anchor);
			insert(target, t13, anchor);
			insert(target, ul, anchor);
			append(ul, li0);
			append(li0, t14);
			append(li0, t15);
			append(li0, t16);
			append(li0, b1);
			append(b1, t17);
			append(b1, t18);
			append(li0, t19);
			append(li0, t20);
			append(li0, t21);
			append(li0, t22);
			append(ul, t23);
			append(ul, li1);
			append(li1, t24);
			append(li1, b2);
			append(b2, t25);
			append(b2, t26);
			append(li1, t27);
			append(li1, t28);
			append(li1, t29);
			append(ul, t30);
			append(ul, li2);
			append(li2, t31);
			append(li2, t32);
			append(li2, t33);
			append(li2, t34);
			append(ul, t35);
			if (if_block1) if_block1.m(ul, null);
			append(ul, t36);
			if (if_block2) if_block2.m(ul, null);
			append(ul, t37);
			if (if_block3) if_block3.m(ul, null);
			insert(target, t38, anchor);
			insert(target, h32, anchor);
			insert(target, t40, anchor);
			if_block4.m(target, anchor);
			insert(target, t41, anchor);
			insert(target, details, anchor);
			append(details, summary);
			append(details, t43);
			append(details, table_1);
			append(table_1, thead);
			append(table_1, t50);
			append(table_1, tbody);

			for (let i = 0; i < each_blocks.length; i += 1) {
				if (each_blocks[i]) {
					each_blocks[i].m(tbody, null);
				}
			}

			insert(target, t51, anchor);
			insert(target, div3, anchor);
			append(div3, button0);
			append(div3, t53);
			append(div3, button1);

			if (!mounted) {
				dispose = [
					listen(canvas_1, "mousemove", /*hover*/ ctx[31]),
					listen(canvas_1, "mouseleave", /*mouseleave_handler*/ ctx[45]),
					listen(button0, "click", /*recenter*/ ctx[33]),
					listen(button1, "click", /*exportKml*/ ctx[34])
				];

				mounted = true;
			}
		},
		p(ctx, dirty) {
			if (dirty[0] & /*timeLabel*/ 1048576) set_data(t0, /*timeLabel*/ ctx[20]);
			if (dirty[0] & /*modelLabel*/ 131072) set_data(t2, /*modelLabel*/ ctx[17]);

			if (current_block_type === (current_block_type = select_block_type(ctx)) && if_block0) {
				if_block0.p(ctx, dirty);
			} else {
				if_block0.d(1);
				if_block0 = current_block_type(ctx);

				if (if_block0) {
					if_block0.c();
					if_block0.m(div0, null);
				}
			}

			if (dirty[0] & /*tip*/ 65536 && t8_value !== (t8_value = (/*tip*/ ctx[16] || 'Najeďte myší na řez a uvidíte hodnoty.') + "")) set_data(t8, t8_value);
			if (dirty[0] & /*diag*/ 32768 && t15_value !== (t15_value = Math.round(/*diag*/ ctx[15].ridge) + "")) set_data(t15, t15_value);
			if (dirty[0] & /*diag*/ 32768 && t17_value !== (t17_value = Math.round(/*diag*/ ctx[15].wind.speed * 3.6) + "")) set_data(t17, t17_value);
			if (dirty[0] & /*diag*/ 32768 && t20_value !== (t20_value = Math.round(/*diag*/ ctx[15].wind.dir) + "")) set_data(t20, t20_value);

			if (dirty[0] & /*diag*/ 32768 && t22_value !== (t22_value = (/*diag*/ ctx[15].wind.speed < 7
			? '. Na použitelnou vlnu spíš slabý.'
			: '.') + "")) set_data(t22, t22_value);

			if (dirty[0] & /*diag*/ 32768 && t25_value !== (t25_value = /*num*/ ctx[26](/*diag*/ ctx[15].maxW) + "")) set_data(t25, t25_value);
			if (dirty[0] & /*diag*/ 32768 && t28_value !== (t28_value = /*diag*/ ctx[15].maxAlt + "")) set_data(t28, t28_value);

			if (dirty[0] & /*diag*/ 32768 && t31_value !== (t31_value = (/*diag*/ ctx[15].trapped
			? 'Vítr a stabilita s výškou přejí zachyceným vlnám: čekejte řadu vln za hřebenem.'
			: 'Vlna se spíš šíří vzhůru: nejsilnější bude přímo nad hřebenem a těsně za ním.') + "")) set_data(t31, t31_value);

			if (dirty[0] & /*diag*/ 32768 && t33_value !== (t33_value = Math.round(/*diag*/ ctx[15].lambda) + "")) set_data(t33, t33_value);

			if (/*diag*/ ctx[15].nonlin > 1) {
				if (if_block1) {
					if_block1.p(ctx, dirty);
				} else {
					if_block1 = create_if_block_4(ctx);
					if_block1.c();
					if_block1.m(ul, t36);
				}
			} else if (if_block1) {
				if_block1.d(1);
				if_block1 = null;
			}

			if (/*diag*/ ctx[15].rotorShare > 0.002) {
				if (if_block2) ; else {
					if_block2 = create_if_block_3();
					if_block2.c();
					if_block2.m(ul, t37);
				}
			} else if (if_block2) {
				if_block2.d(1);
				if_block2 = null;
			}

			if (/*scene*/ ctx[14].prof.topData < 7000) {
				if (if_block3) {
					if_block3.p(ctx, dirty);
				} else {
					if_block3 = create_if_block_2(ctx);
					if_block3.c();
					if_block3.m(ul, null);
				}
			} else if (if_block3) {
				if_block3.d(1);
				if_block3 = null;
			}

			if (current_block_type_1 === (current_block_type_1 = select_block_type_1(ctx)) && if_block4) {
				if_block4.p(ctx, dirty);
			} else {
				if_block4.d(1);
				if_block4 = current_block_type_1(ctx);

				if (if_block4) {
					if_block4.c();
					if_block4.m(t41.parentNode, t41);
				}
			}

			if (dirty[0] & /*num, table*/ 67371008) {
				each_value = ensure_array_like(/*table*/ ctx[18]);
				let i;

				for (i = 0; i < each_value.length; i += 1) {
					const child_ctx = get_each_context(ctx, each_value, i);

					if (each_blocks[i]) {
						each_blocks[i].p(child_ctx, dirty);
					} else {
						each_blocks[i] = create_each_block(child_ctx);
						each_blocks[i].c();
						each_blocks[i].m(tbody, null);
					}
				}

				for (; i < each_blocks.length; i += 1) {
					each_blocks[i].d(1);
				}

				each_blocks.length = each_value.length;
			}
		},
		d(detaching) {
			if (detaching) {
				detach(p0);
				detach(t3);
				detach(div0);
				detach(t4);
				detach(h30);
				detach(t6);
				detach(div2);
				detach(t9);
				detach(p1);
				detach(t11);
				detach(h31);
				detach(t13);
				detach(ul);
				detach(t38);
				detach(h32);
				detach(t40);
				detach(t41);
				detach(details);
				detach(t51);
				detach(div3);
			}

			if_block0.d();
			/*canvas_1_binding*/ ctx[44](null);
			div2_resize_listener();
			if (if_block1) if_block1.d();
			if (if_block2) if_block2.d();
			if (if_block3) if_block3.d();
			if_block4.d(detaching);
			destroy_each(each_blocks, detaching);
			mounted = false;
			run_all(dispose);
		}
	};
}

// (50:12) {:else}
function create_else_block_1(ctx) {
	let span0;
	let t0;
	let i;
	let span1;
	let t1;
	let t2;
	let t3;
	let b;
	let t4;

	return {
		c() {
			span0 = element("span");
			t0 = text(/*alt*/ ctx[0]);
			i = element("i");
			span1 = element("span");
			t1 = text(/*altTop*/ ctx[21]);
			t2 = text(" m");
			t3 = space();
			b = element("b");
			t4 = text(" končí v mraku");
			set_style(i, "background", gradient(altColor));
			attr(i, "class", "svelte-cqfgr9");
			attr(b, "class", "hatch svelte-cqfgr9");
		},
		m(target, anchor) {
			insert(target, span0, anchor);
			append(span0, t0);
			insert(target, i, anchor);
			insert(target, span1, anchor);
			append(span1, t1);
			append(span1, t2);
			insert(target, t3, anchor);
			insert(target, b, anchor);
			insert(target, t4, anchor);
		},
		p(ctx, dirty) {
			if (dirty[0] & /*alt*/ 1) set_data(t0, /*alt*/ ctx[0]);
			if (dirty[0] & /*altTop*/ 2097152) set_data(t1, /*altTop*/ ctx[21]);
		},
		d(detaching) {
			if (detaching) {
				detach(span0);
				detach(i);
				detach(span1);
				detach(t3);
				detach(b);
				detach(t4);
			}
		}
	};
}

// (47:40) 
function create_if_block_6(ctx) {
	let b0;
	let t0;
	let b1;
	let t1;

	return {
		c() {
			b0 = element("b");
			t0 = text(" silné zpomalení větru\n                ");
			b1 = element("b");
			t1 = text(" možný rotor");
			set_style(b0, "background", "#fbb315");
			attr(b0, "class", "svelte-cqfgr9");
			set_style(b1, "background", "#dc3c3d");
			attr(b1, "class", "svelte-cqfgr9");
		},
		m(target, anchor) {
			insert(target, b0, anchor);
			insert(target, t0, anchor);
			insert(target, b1, anchor);
			insert(target, t1, anchor);
		},
		p: noop,
		d(detaching) {
			if (detaching) {
				detach(b0);
				detach(t0);
				detach(b1);
				detach(t1);
			}
		}
	};
}

// (45:12) {#if layer === 'w'}
function create_if_block_5(ctx) {
	let span0;
	let t0;
	let t1_value = /*num*/ ctx[26](/*wMax*/ ctx[19]) + "";
	let t1;
	let i;
	let span1;
	let t2;
	let t3_value = /*num*/ ctx[26](/*wMax*/ ctx[19]) + "";
	let t3;
	let t4;

	return {
		c() {
			span0 = element("span");
			t0 = text("−");
			t1 = text(t1_value);
			i = element("i");
			span1 = element("span");
			t2 = text("+");
			t3 = text(t3_value);
			t4 = text(" m/s");
			set_style(i, "background", gradient(wLegend));
			attr(i, "class", "svelte-cqfgr9");
		},
		m(target, anchor) {
			insert(target, span0, anchor);
			append(span0, t0);
			append(span0, t1);
			insert(target, i, anchor);
			insert(target, span1, anchor);
			append(span1, t2);
			append(span1, t3);
			append(span1, t4);
		},
		p(ctx, dirty) {
			if (dirty[0] & /*wMax*/ 524288 && t1_value !== (t1_value = /*num*/ ctx[26](/*wMax*/ ctx[19]) + "")) set_data(t1, t1_value);
			if (dirty[0] & /*wMax*/ 524288 && t3_value !== (t3_value = /*num*/ ctx[26](/*wMax*/ ctx[19]) + "")) set_data(t3, t3_value);
		},
		d(detaching) {
			if (detaching) {
				detach(span0);
				detach(i);
				detach(span1);
			}
		}
	};
}

// (81:12) {#if diag.nonlin > 1}
function create_if_block_4(ctx) {
	let li;
	let t0;
	let t1_value = /*num*/ ctx[26](/*diag*/ ctx[15].nonlin) + "";
	let t1;
	let t2;

	return {
		c() {
			li = element("li");
			t0 = text("⚠ Proudění je silně nelineární (NH/U = ");
			t1 = text(t1_value);
			t2 = text("). Vlny se mohou lámat a vzduch hory\n                    obtékat. Spočtené rychlosti berte jako horní odhad.");
			attr(li, "class", "warn svelte-cqfgr9");
		},
		m(target, anchor) {
			insert(target, li, anchor);
			append(li, t0);
			append(li, t1);
			append(li, t2);
		},
		p(ctx, dirty) {
			if (dirty[0] & /*diag*/ 32768 && t1_value !== (t1_value = /*num*/ ctx[26](/*diag*/ ctx[15].nonlin) + "")) set_data(t1, t1_value);
		},
		d(detaching) {
			if (detaching) {
				detach(li);
			}
		}
	};
}

// (87:12) {#if diag.rotorShare > 0.002}
function create_if_block_3(ctx) {
	let li;

	return {
		c() {
			li = element("li");
			li.textContent = "⚠ Pod vlnou vychází obrácené proudění u země. Počítejte s rotory a silnou turbulencí.";
			attr(li, "class", "warn svelte-cqfgr9");
		},
		m(target, anchor) {
			insert(target, li, anchor);
		},
		d(detaching) {
			if (detaching) {
				detach(li);
			}
		}
	};
}

// (90:12) {#if scene.prof.topData < 7000}
function create_if_block_2(ctx) {
	let li;
	let t0;
	let t1_value = Math.round(/*scene*/ ctx[14].prof.topData) + "";
	let t1;
	let t2;

	return {
		c() {
			li = element("li");
			t0 = text("⚠ Model dodal data jen do ");
			t1 = text(t1_value);
			t2 = text(" m. Výš jde o odhad, zkuste ECMWF.");
			attr(li, "class", "warn svelte-cqfgr9");
		},
		m(target, anchor) {
			insert(target, li, anchor);
			append(li, t0);
			append(li, t1);
			append(li, t2);
		},
		p(ctx, dirty) {
			if (dirty[0] & /*scene*/ 16384 && t1_value !== (t1_value = Math.round(/*scene*/ ctx[14].prof.topData) + "")) set_data(t1, t1_value);
		},
		d(detaching) {
			if (detaching) {
				detach(li);
			}
		}
	};
}

// (115:8) {:else}
function create_else_block(ctx) {
	let p;

	return {
		c() {
			p = element("p");
			p.textContent = "Počítám časovou řadu…";
			attr(p, "class", "hint svelte-cqfgr9");
		},
		m(target, anchor) {
			insert(target, p, anchor);
		},
		p: noop,
		d(detaching) {
			if (detaching) {
				detach(p);
			}
		}
	};
}

// (98:8) {#if series.length}
function create_if_block_1(ctx) {
	let div0;
	let t0;
	let div1;
	let span0;
	let t1_value = /*fmt*/ ctx[27](/*series*/ ctx[5][0].ts) + "";
	let t1;
	let span1;
	let t2_value = /*fmt*/ ctx[27](/*series*/ ctx[5][/*series*/ ctx[5].length - 1].ts) + "";
	let t2;
	let t3;
	let p;
	let t4;
	let t5_value = /*num*/ ctx[26](/*seriesTop*/ ctx[6]) + "";
	let t5;
	let t6;
	let each_value_1 = ensure_array_like(/*series*/ ctx[5]);
	let each_blocks = [];

	for (let i = 0; i < each_value_1.length; i += 1) {
		each_blocks[i] = create_each_block_1(get_each_context_1(ctx, each_value_1, i));
	}

	return {
		c() {
			div0 = element("div");

			for (let i = 0; i < each_blocks.length; i += 1) {
				each_blocks[i].c();
			}

			t0 = space();
			div1 = element("div");
			span0 = element("span");
			t1 = text(t1_value);
			span1 = element("span");
			t2 = text(t2_value);
			t3 = space();
			p = element("p");
			t4 = text("Silné stoupání mezi 2 a 6 km nad okolím, nejvyšší sloupec ");
			t5 = text(t5_value);
			t6 = text(" m/s. Klik přepne čas.");
			attr(div0, "class", "bars svelte-cqfgr9");
			attr(div1, "class", "axis svelte-cqfgr9");
			attr(p, "class", "hint svelte-cqfgr9");
		},
		m(target, anchor) {
			insert(target, div0, anchor);

			for (let i = 0; i < each_blocks.length; i += 1) {
				if (each_blocks[i]) {
					each_blocks[i].m(div0, null);
				}
			}

			insert(target, t0, anchor);
			insert(target, div1, anchor);
			append(div1, span0);
			append(span0, t1);
			append(div1, span1);
			append(span1, t2);
			insert(target, t3, anchor);
			insert(target, p, anchor);
			append(p, t4);
			append(p, t5);
			append(p, t6);
		},
		p(ctx, dirty) {
			if (dirty[0] & /*fmt, series, num, ti, seriesMax*/ 205520932 | dirty[1] & /*pickTime*/ 2) {
				each_value_1 = ensure_array_like(/*series*/ ctx[5]);
				let i;

				for (i = 0; i < each_value_1.length; i += 1) {
					const child_ctx = get_each_context_1(ctx, each_value_1, i);

					if (each_blocks[i]) {
						each_blocks[i].p(child_ctx, dirty);
					} else {
						each_blocks[i] = create_each_block_1(child_ctx);
						each_blocks[i].c();
						each_blocks[i].m(div0, null);
					}
				}

				for (; i < each_blocks.length; i += 1) {
					each_blocks[i].d(1);
				}

				each_blocks.length = each_value_1.length;
			}

			if (dirty[0] & /*series*/ 32 && t1_value !== (t1_value = /*fmt*/ ctx[27](/*series*/ ctx[5][0].ts) + "")) set_data(t1, t1_value);
			if (dirty[0] & /*series*/ 32 && t2_value !== (t2_value = /*fmt*/ ctx[27](/*series*/ ctx[5][/*series*/ ctx[5].length - 1].ts) + "")) set_data(t2, t2_value);
			if (dirty[0] & /*seriesTop*/ 64 && t5_value !== (t5_value = /*num*/ ctx[26](/*seriesTop*/ ctx[6]) + "")) set_data(t5, t5_value);
		},
		d(detaching) {
			if (detaching) {
				detach(div0);
				detach(t0);
				detach(div1);
				detach(t3);
				detach(p);
			}

			destroy_each(each_blocks, detaching);
		}
	};
}

// (100:16) {#each series as s}
function create_each_block_1(ctx) {
	let button;
	let span;
	let t;
	let button_title_value;
	let button_aria_label_value;
	let mounted;
	let dispose;

	function click_handler_1() {
		return /*click_handler_1*/ ctx[47](/*s*/ ctx[75]);
	}

	return {
		c() {
			button = element("button");
			span = element("span");
			t = space();
			set_style(span, "height", Math.max(2, /*s*/ ctx[75].w / /*seriesMax*/ ctx[22] * 64) + "px");
			attr(span, "class", "svelte-cqfgr9");
			attr(button, "title", button_title_value = "" + (/*fmt*/ ctx[27](/*s*/ ctx[75].ts) + ": " + /*num*/ ctx[26](/*s*/ ctx[75].w) + " m/s"));
			attr(button, "aria-label", button_aria_label_value = "" + (/*fmt*/ ctx[27](/*s*/ ctx[75].ts) + ": " + /*num*/ ctx[26](/*s*/ ctx[75].w) + " m/s"));
			attr(button, "class", "svelte-cqfgr9");
			toggle_class(button, "now", /*s*/ ctx[75].i === /*ti*/ ctx[2]);
		},
		m(target, anchor) {
			insert(target, button, anchor);
			append(button, span);
			append(button, t);

			if (!mounted) {
				dispose = listen(button, "click", click_handler_1);
				mounted = true;
			}
		},
		p(new_ctx, dirty) {
			ctx = new_ctx;

			if (dirty[0] & /*series, seriesMax*/ 4194336) {
				set_style(span, "height", Math.max(2, /*s*/ ctx[75].w / /*seriesMax*/ ctx[22] * 64) + "px");
			}

			if (dirty[0] & /*series*/ 32 && button_title_value !== (button_title_value = "" + (/*fmt*/ ctx[27](/*s*/ ctx[75].ts) + ": " + /*num*/ ctx[26](/*s*/ ctx[75].w) + " m/s"))) {
				attr(button, "title", button_title_value);
			}

			if (dirty[0] & /*series*/ 32 && button_aria_label_value !== (button_aria_label_value = "" + (/*fmt*/ ctx[27](/*s*/ ctx[75].ts) + ": " + /*num*/ ctx[26](/*s*/ ctx[75].w) + " m/s"))) {
				attr(button, "aria-label", button_aria_label_value);
			}

			if (dirty[0] & /*series, ti*/ 36) {
				toggle_class(button, "now", /*s*/ ctx[75].i === /*ti*/ ctx[2]);
			}
		},
		d(detaching) {
			if (detaching) {
				detach(button);
			}

			mounted = false;
			dispose();
		}
	};
}

// (124:20) {#each table as r}
function create_each_block(ctx) {
	let tr;
	let td0;
	let t0_value = /*r*/ ctx[72].z + "";
	let t0;
	let t1;
	let td1;
	let t2_value = Math.round(/*r*/ ctx[72].speed * 3.6) + "";
	let t2;
	let t3;
	let td2;
	let t4_value = Math.round(/*r*/ ctx[72].dir) + "";
	let t4;
	let t5;
	let t6;
	let td3;
	let t7_value = /*num*/ ctx[26](/*r*/ ctx[72].w) + "";
	let t7;
	let t8;
	let td4;
	let t9_value = /*r*/ ctx[72].n.toFixed(4).replace('.', ',') + "";
	let t9;
	let t10;
	let td5;
	let t11_value = /*num*/ ctx[26](/*r*/ ctx[72].spread) + "";
	let t11;
	let t12;
	let t13;

	return {
		c() {
			tr = element("tr");
			td0 = element("td");
			t0 = text(t0_value);
			t1 = text(" m");
			td1 = element("td");
			t2 = text(t2_value);
			t3 = text(" km/h");
			td2 = element("td");
			t4 = text(t4_value);
			t5 = text("°");
			t6 = space();
			td3 = element("td");
			t7 = text(t7_value);
			t8 = text(" m/s");
			td4 = element("td");
			t9 = text(t9_value);
			t10 = text(" s⁻¹");
			td5 = element("td");
			t11 = text(t11_value);
			t12 = text(" K");
			t13 = space();
			attr(td0, "class", "svelte-cqfgr9");
			attr(td1, "class", "svelte-cqfgr9");
			attr(td2, "class", "svelte-cqfgr9");
			attr(td3, "class", "svelte-cqfgr9");
			attr(td4, "class", "svelte-cqfgr9");
			attr(td5, "class", "svelte-cqfgr9");
		},
		m(target, anchor) {
			insert(target, tr, anchor);
			append(tr, td0);
			append(td0, t0);
			append(td0, t1);
			append(tr, td1);
			append(td1, t2);
			append(td1, t3);
			append(tr, td2);
			append(td2, t4);
			append(td2, t5);
			append(tr, t6);
			append(tr, td3);
			append(td3, t7);
			append(td3, t8);
			append(tr, td4);
			append(td4, t9);
			append(td4, t10);
			append(tr, td5);
			append(td5, t11);
			append(td5, t12);
			append(tr, t13);
		},
		p(ctx, dirty) {
			if (dirty[0] & /*table*/ 262144 && t0_value !== (t0_value = /*r*/ ctx[72].z + "")) set_data(t0, t0_value);
			if (dirty[0] & /*table*/ 262144 && t2_value !== (t2_value = Math.round(/*r*/ ctx[72].speed * 3.6) + "")) set_data(t2, t2_value);
			if (dirty[0] & /*table*/ 262144 && t4_value !== (t4_value = Math.round(/*r*/ ctx[72].dir) + "")) set_data(t4, t4_value);
			if (dirty[0] & /*table*/ 262144 && t7_value !== (t7_value = /*num*/ ctx[26](/*r*/ ctx[72].w) + "")) set_data(t7, t7_value);
			if (dirty[0] & /*table*/ 262144 && t9_value !== (t9_value = /*r*/ ctx[72].n.toFixed(4).replace('.', ',') + "")) set_data(t9, t9_value);
			if (dirty[0] & /*table*/ 262144 && t11_value !== (t11_value = /*num*/ ctx[26](/*r*/ ctx[72].spread) + "")) set_data(t11, t11_value);
		},
		d(detaching) {
			if (detaching) {
				detach(tr);
			}
		}
	};
}

function create_fragment(ctx) {
	let div0;
	let t1;
	let section_1;
	let div1;
	let t3;
	let p0;
	let t5;
	let div2;
	let label0;
	let t6;
	let select0;
	let t7;
	let label1;
	let t8;
	let select1;
	let t9;
	let div3;
	let label2;
	let t10;
	let b0;
	let t11;
	let t12;
	let t13;
	let input0;
	let t14;
	let label3;
	let t15;
	let b1;
	let t16_value = /*num*/ ctx[26](/*sink*/ ctx[9]) + "";
	let t16;
	let t17;
	let t18;
	let input1;
	let t19;
	let t20;
	let t21;
	let t22;
	let p1;
	let mounted;
	let dispose;
	let each_value_3 = ensure_array_like(/*MODELS*/ ctx[24]);
	let each_blocks_1 = [];

	for (let i = 0; i < each_value_3.length; i += 1) {
		each_blocks_1[i] = create_each_block_3(get_each_context_3(ctx, each_value_3, i));
	}

	let each_value_2 = ensure_array_like(/*LAYERS*/ ctx[25]);
	let each_blocks = [];

	for (let i = 0; i < each_value_2.length; i += 1) {
		each_blocks[i] = create_each_block_2(get_each_context_2(ctx, each_value_2, i));
	}

	let if_block0 = /*busy*/ ctx[11] && create_if_block_8(ctx);
	let if_block1 = /*error*/ ctx[12] && create_if_block_7(ctx);
	let if_block2 = /*scene*/ ctx[14] && /*diag*/ ctx[15] && create_if_block(ctx);

	return {
		c() {
			div0 = element("div");
			div0.textContent = `${/*title*/ ctx[23]}`;
			t1 = space();
			section_1 = element("section");
			div1 = element("div");
			div1.textContent = `${/*title*/ ctx[23]}`;
			t3 = space();
			p0 = element("p");
			p0.textContent = "Klikněte do mapy v horách. Klik uvnitř spočtené oblasti posune řez, klik mimo ni spočítá novou.";
			t5 = space();
			div2 = element("div");
			label0 = element("label");
			t6 = text("Model\n            ");
			select0 = element("select");

			for (let i = 0; i < each_blocks_1.length; i += 1) {
				each_blocks_1[i].c();
			}

			t7 = space();
			label1 = element("label");
			t8 = text("Vrstva\n            ");
			select1 = element("select");

			for (let i = 0; i < each_blocks.length; i += 1) {
				each_blocks[i].c();
			}

			t9 = space();
			div3 = element("div");
			label2 = element("label");
			t10 = text("Výška: ");
			b0 = element("b");
			t11 = text(/*alt*/ ctx[0]);
			t12 = text(" m n. m.");
			t13 = space();
			input0 = element("input");
			t14 = space();
			label3 = element("label");
			t15 = text("Klesání kluzáku: ");
			b1 = element("b");
			t16 = text(t16_value);
			t17 = text(" m/s");
			t18 = space();
			input1 = element("input");
			t19 = space();
			if (if_block0) if_block0.c();
			t20 = space();
			if (if_block1) if_block1.c();
			t21 = space();
			if (if_block2) if_block2.c();
			t22 = space();
			p1 = element("p");
			p1.textContent = "Zjednodušený lineární výpočet z jedné sondáže na návětrné straně. Nezahrnuje termiku, srážky ani denní\n        brízy. Není to letecká předpověď: před letem ověřte oficiální meteorologické informace.\n        Terén: Terrain Tiles (Mapzen, AWS Open Data).";
			attr(div0, "class", "plugin__mobile-header");
			attr(div1, "class", "plugin__title plugin__title--chevron-back");
			attr(p0, "class", "hint svelte-cqfgr9");
			attr(select0, "class", "svelte-cqfgr9");
			if (/*model*/ ctx[7] === void 0) add_render_callback(() => /*select0_change_handler*/ ctx[39].call(select0));
			attr(label0, "class", "svelte-cqfgr9");
			attr(select1, "class", "svelte-cqfgr9");
			if (/*layer*/ ctx[8] === void 0) add_render_callback(() => /*select1_change_handler*/ ctx[41].call(select1));
			attr(label1, "class", "svelte-cqfgr9");
			attr(div2, "class", "row svelte-cqfgr9");
			attr(input0, "type", "range");
			attr(input0, "min", /*altMin*/ ctx[10]);
			attr(input0, "max", /*altMax*/ ctx[1]);
			attr(input0, "step", "100");
			attr(input0, "class", "svelte-cqfgr9");
			attr(label2, "class", "svelte-cqfgr9");
			attr(input1, "type", "range");
			attr(input1, "min", "0.4");
			attr(input1, "max", "3");
			attr(input1, "step", "0.1");
			attr(input1, "class", "svelte-cqfgr9");
			attr(label3, "class", "svelte-cqfgr9");
			attr(div3, "class", "row svelte-cqfgr9");
			attr(p1, "class", "hint foot svelte-cqfgr9");
			attr(section_1, "class", "plugin__content");
		},
		m(target, anchor) {
			insert(target, div0, anchor);
			insert(target, t1, anchor);
			insert(target, section_1, anchor);
			append(section_1, div1);
			append(section_1, t3);
			append(section_1, p0);
			append(section_1, t5);
			append(section_1, div2);
			append(div2, label0);
			append(label0, t6);
			append(label0, select0);

			for (let i = 0; i < each_blocks_1.length; i += 1) {
				if (each_blocks_1[i]) {
					each_blocks_1[i].m(select0, null);
				}
			}

			select_option(select0, /*model*/ ctx[7], true);
			append(div2, t7);
			append(div2, label1);
			append(label1, t8);
			append(label1, select1);

			for (let i = 0; i < each_blocks.length; i += 1) {
				if (each_blocks[i]) {
					each_blocks[i].m(select1, null);
				}
			}

			select_option(select1, /*layer*/ ctx[8], true);
			append(section_1, t9);
			append(section_1, div3);
			append(div3, label2);
			append(label2, t10);
			append(label2, b0);
			append(b0, t11);
			append(b0, t12);
			append(label2, t13);
			append(label2, input0);
			set_input_value(input0, /*alt*/ ctx[0]);
			append(div3, t14);
			append(div3, label3);
			append(label3, t15);
			append(label3, b1);
			append(b1, t16);
			append(b1, t17);
			append(label3, t18);
			append(label3, input1);
			set_input_value(input1, /*sink*/ ctx[9]);
			append(section_1, t19);
			if (if_block0) if_block0.m(section_1, null);
			append(section_1, t20);
			if (if_block1) if_block1.m(section_1, null);
			append(section_1, t21);
			if (if_block2) if_block2.m(section_1, null);
			append(section_1, t22);
			append(section_1, p1);

			if (!mounted) {
				dispose = [
					listen(div1, "click", /*click_handler*/ ctx[38]),
					listen(select0, "change", /*select0_change_handler*/ ctx[39]),
					listen(select0, "change", /*change_handler*/ ctx[40]),
					listen(select1, "change", /*select1_change_handler*/ ctx[41]),
					listen(select1, "change", /*redraw*/ ctx[30]),
					listen(input0, "change", /*input0_change_input_handler*/ ctx[42]),
					listen(input0, "input", /*input0_change_input_handler*/ ctx[42]),
					listen(input0, "input", /*redrawSoon*/ ctx[29]),
					listen(input1, "change", /*input1_change_input_handler*/ ctx[43]),
					listen(input1, "input", /*input1_change_input_handler*/ ctx[43]),
					listen(input1, "input", /*redrawSoon*/ ctx[29])
				];

				mounted = true;
			}
		},
		p(ctx, dirty) {
			if (dirty[0] & /*MODELS*/ 16777216) {
				each_value_3 = ensure_array_like(/*MODELS*/ ctx[24]);
				let i;

				for (i = 0; i < each_value_3.length; i += 1) {
					const child_ctx = get_each_context_3(ctx, each_value_3, i);

					if (each_blocks_1[i]) {
						each_blocks_1[i].p(child_ctx, dirty);
					} else {
						each_blocks_1[i] = create_each_block_3(child_ctx);
						each_blocks_1[i].c();
						each_blocks_1[i].m(select0, null);
					}
				}

				for (; i < each_blocks_1.length; i += 1) {
					each_blocks_1[i].d(1);
				}

				each_blocks_1.length = each_value_3.length;
			}

			if (dirty[0] & /*model, MODELS*/ 16777344) {
				select_option(select0, /*model*/ ctx[7]);
			}

			if (dirty[0] & /*LAYERS*/ 33554432) {
				each_value_2 = ensure_array_like(/*LAYERS*/ ctx[25]);
				let i;

				for (i = 0; i < each_value_2.length; i += 1) {
					const child_ctx = get_each_context_2(ctx, each_value_2, i);

					if (each_blocks[i]) {
						each_blocks[i].p(child_ctx, dirty);
					} else {
						each_blocks[i] = create_each_block_2(child_ctx);
						each_blocks[i].c();
						each_blocks[i].m(select1, null);
					}
				}

				for (; i < each_blocks.length; i += 1) {
					each_blocks[i].d(1);
				}

				each_blocks.length = each_value_2.length;
			}

			if (dirty[0] & /*layer, LAYERS*/ 33554688) {
				select_option(select1, /*layer*/ ctx[8]);
			}

			if (dirty[0] & /*alt*/ 1) set_data(t11, /*alt*/ ctx[0]);

			if (dirty[0] & /*altMin*/ 1024) {
				attr(input0, "min", /*altMin*/ ctx[10]);
			}

			if (dirty[0] & /*altMax*/ 2) {
				attr(input0, "max", /*altMax*/ ctx[1]);
			}

			if (dirty[0] & /*alt*/ 1) {
				set_input_value(input0, /*alt*/ ctx[0]);
			}

			if (dirty[0] & /*sink*/ 512 && t16_value !== (t16_value = /*num*/ ctx[26](/*sink*/ ctx[9]) + "")) set_data(t16, t16_value);

			if (dirty[0] & /*sink*/ 512) {
				set_input_value(input1, /*sink*/ ctx[9]);
			}

			if (/*busy*/ ctx[11]) {
				if (if_block0) {
					if_block0.p(ctx, dirty);
				} else {
					if_block0 = create_if_block_8(ctx);
					if_block0.c();
					if_block0.m(section_1, t20);
				}
			} else if (if_block0) {
				if_block0.d(1);
				if_block0 = null;
			}

			if (/*error*/ ctx[12]) {
				if (if_block1) {
					if_block1.p(ctx, dirty);
				} else {
					if_block1 = create_if_block_7(ctx);
					if_block1.c();
					if_block1.m(section_1, t21);
				}
			} else if (if_block1) {
				if_block1.d(1);
				if_block1 = null;
			}

			if (/*scene*/ ctx[14] && /*diag*/ ctx[15]) {
				if (if_block2) {
					if_block2.p(ctx, dirty);
				} else {
					if_block2 = create_if_block(ctx);
					if_block2.c();
					if_block2.m(section_1, t22);
				}
			} else if (if_block2) {
				if_block2.d(1);
				if_block2 = null;
			}
		},
		i: noop,
		o: noop,
		d(detaching) {
			if (detaching) {
				detach(div0);
				detach(t1);
				detach(section_1);
			}

			destroy_each(each_blocks_1, detaching);
			destroy_each(each_blocks, detaching);
			if (if_block0) if_block0.d();
			if (if_block1) if_block1.d();
			if (if_block2) if_block2.d();
			mounted = false;
			run_all(dispose);
		}
	};
}

const N = 256;
const DX = 700;
const UPWIND_KM = 50;

function instance($$self, $$props, $$invalidate) {
	let seriesTop;
	let seriesMax;
	let timeLabel;
	let altTop;
	const { name, title } = config;

	const MODELS = [
		['ecmwf', 'ECMWF (svět)'],
		['czeAladin', 'ALADIN (Česko)'],
		['iconD2', 'ICON-D2 (střední Evropa)'],
		['iconEu', 'ICON-EU (Evropa)'],
		['arome', 'AROME (Francie, Alpy)'],
		['icon', 'ICON (svět)'],
		['gfs', 'GFS (svět)']
	];

	const LAYERS = [
		['w', 'Stoupání a klesání'],
		['climb', 'Kam vynese stoupání odsud'],
		['ceiling', 'Strop vlny'],
		['rotor', 'Riziko rotoru']
	];

	let model = 'ecmwf';
	let layer = 'w';
	let alt = 3000;
	let sink = 0.8;
	let altMin = 500;
	let altMax = 10000;
	let busy = '';
	let error = '';
	let loc = null;
	let point = [N / 2, N / 2];
	let grid = null;
	let elev = null;
	let elevKey = '';
	let ref = 0;
	let data = null;
	let ti = 0;
	let scene = null;
	let diag = null;
	let section = null;
	let view = null;
	let canvas;
	let width = 0;
	let tip = '';
	let modelLabel = '';
	let series = [];
	let table = [];
	let wMax = 3;
	let job = 0;
	let solveJob = 0;
	let timer;
	let drawTimer;
	let overlay = null;
	let line = null;
	const num = x => x.toFixed(1).replace('.', ',').replace('-', '−');

	const fmt = ts => new Date(ts).toLocaleString('cs-CZ', {
		weekday: 'short',
		day: 'numeric',
		month: 'numeric',
		hour: '2-digit',
		minute: '2-digit'
	});

	const pause = () => new Promise(r => setTimeout(r, 30));
	const nearest = (ts, t) => ts.reduce((best, x, i) => Math.abs(x - t) < Math.abs(ts[best] - t) ? i : best, 0);

	const fetchSounding = async (lat, lon) => {
		const res = await getPointForecastData(model, { lat, lon, step: 3 }, { header: true, sounding: true });
		const s = res.data?.sounding;

		if (!s?.ts?.length || parseSounding(s, 0).length < 4) {
			throw new Error('Tento model tu nedodává výšková data. Zkuste ECMWF nebo jiné místo.');
		}

		return s;
	};

	const upwind = (g, dir) => {
		const a = dir * Math.PI / 180;
		const c = UPWIND_KM * 1000 / g.dx;
		return fromCell(g, N / 2 + Math.sin(a) * c, N / 2 - Math.cos(a) * c);
	};

	async function load(lat, lon) {
		const id = ++job;
		solveJob++;
		$$invalidate(12, error = '');
		$$invalidate(11, busy = 'Stahuji terén a sondáž…');
		$$invalidate(13, loc = { lat, lon });

		try {
			const g = makeGrid(lat, lon, N, DX);
			const key = `${lat.toFixed(4)}/${lon.toFixed(4)}`;

			const [e, center] = await Promise.all([
				key === elevKey && elev
				? Promise.resolve(elev)
				: loadTerrain(g),
				fetchSounding(lat, lon)
			]);

			if (id !== job) {
				return;
			}

			const r = referenceHeight(e);
			const i = nearest(center.ts, store.get('timestamp'));
			const dir = windAt(buildProfile(parseSounding(center, i), r), r + 1500).dir;
			const up = upwind(g, dir);
			const d = await fetchSounding(up.lat, up.lon).catch(() => center);

			if (id !== job) {
				return;
			}

			const moved = key !== elevKey;
			grid = g;
			elev = e;
			elevKey = key;
			ref = r;
			$$invalidate(36, data = d);
			$$invalidate(2, ti = nearest(d.ts, store.get('timestamp')));
			$$invalidate(17, modelLabel = MODELS.find(m => m[0] === model)?.[1] ?? model);
			$$invalidate(10, altMin = Math.ceil(r / 100) * 100);
			$$invalidate(1, altMax = altMin + 9500);

			if (moved) {
				point = [N / 2, N / 2];
			}

			await compute();

			if (id !== job) {
				return;
			}

			if (moved && diag) {
				$$invalidate(0, alt = Math.round((diag.ridge + 1000) / 100) * 100);
				redraw();
			}

			if (id === job) {
				await computeSeries(id);
			}
		} catch(err) {
			if (id === job) {
				clearMap();
				$$invalidate(14, scene = null);
				$$invalidate(5, series = []);
				$$invalidate(11, busy = '');

				$$invalidate(12, error = err instanceof Error
				? err.message
				: 'Data se nepodařilo načíst. Zkuste to znovu.');
			}
		}
	}

	async function compute() {
		const id = ++solveJob;

		if (!elev || !data) {
			return;
		}

		$$invalidate(11, busy = 'Počítám vlny…');
		await pause();

		if (id !== solveJob) {
			return;
		}

		try {
			const prof = buildProfile(parseSounding(data, ti), ref);
			const field = solveWaves(taper(elev, N, ref), N, DX, prof, OUT_LEVELS);
			$$invalidate(14, scene = buildScene(elev, N, prof, field, windAt(prof, ref + 1000).dir));
			$$invalidate(15, diag = diagnose(scene));
			$$invalidate(12, error = '');
		} catch(err) {
			$$invalidate(14, scene = null);
			clearMap();
			$$invalidate(12, error = err instanceof Error ? err.message : 'Výpočet selhal.');
		}

		$$invalidate(11, busy = '');
		redraw();
		await tick();
	}

	async function computeSeries(id) {
		$$invalidate(5, series = []);

		if (!elev || !data) {
			return;
		}

		const d = data;
		const half = N / 2;
		const h = halve(taper(elev, N, ref), N);
		const from = nearest(d.ts, Date.now());
		const out = [];
		const [a, b] = inner(half, 0.25);

		for (let i = from; i < Math.min(d.ts.length, from + 25); i++) {
			await pause();

			if (id !== job) {
				return;
			}

			try {
				const f = solveWaves(h, half, DX * 2, buildProfile(parseSounding(d, i), ref), [10, 15, 20, 25, 30], false);
				let best = 0;

				for (const w of f.w) {
					const v = [];

					for (let j = a; j < b; j++) {
						for (let q = a; q < b; q++) {
							v.push(w[j * half + q]);
						}
					}

					v.sort((x, y) => x - y);
					best = Math.max(best, v[Math.floor(v.length * 0.99)]);
				}

				out.push({ i, ts: d.ts[i], w: best });
			} catch {
				
			}
		}

		$$invalidate(5, series = out);
	}

	function clearMap() {
		overlay?.remove();
		line?.remove();
		overlay = null;
		line = null;
	}

	function redrawSoon() {
		clearTimeout(drawTimer);
		drawTimer = setTimeout(redraw, 60);
	}

	function redraw() {
		if (!scene || !grid || !diag) {
			return;
		}

		$$invalidate(19, wMax = Math.max(2, Math.min(8, Math.ceil(diag.maxW * 0.7))));
		let L_;

		if (layer === 'w') {
			L_ = {
				kind: 'w',
				data: wMap(scene, alt),
				max: wMax
			};
		} else if (layer === 'rotor') {
			L_ = { kind: 'rotor', data: scene.field.rotor };
		} else {
			const c = layer === 'climb'
			? climbMap(scene, alt, sink)
			: ceilingMap(scene, alt, sink);

			L_ = {
				kind: 'climb',
				data: c,
				lo: alt,
				hi: Math.max(alt + 1000, altMax)
			};
		}

		const url = drawMap(L_, N).toDataURL();
		const [a, b] = inner(N);
		const nw = fromCell(grid, a, a);
		const se = fromCell(grid, b, b);
		const bounds = [[se.lat, nw.lon], [nw.lat, se.lon]];

		if (overlay) {
			overlay.setBounds(bounds);
			overlay.setUrl(url);
		} else {
			overlay = new L.ImageOverlay(url, bounds, { opacity: 0.85 }).addTo(map);
		}

		const dir = diag.wind.dir;
		$$invalidate(37, section = crossSection(scene, point[0], point[1], dir));

		const ends = section.ends.map(([x, y]) => {
			const p = fromCell(grid, x, y);
			return [p.lat, p.lon];
		});

		line?.remove();

		line = new L.Polyline(ends,
		{
				color: '#191919',
				weight: 2,
				dashArray: '6 5'
			}).addTo(map);

		const s = scene;
		$$invalidate(18, table = []);

		for (let z = Math.ceil((s.prof.ref + 1) / 500) * 500; z <= s.prof.ref + 9500; z += 500) {
			table.push({
				z,
				...windAt(s.prof, z),
				w: bilinear(wMap(s, z).map(v => v !== v ? 0 : v), N, point[0], point[1]),
				n: Math.sqrt(sample(s.prof, s.prof.n2, z)),
				spread: sample(s.prof, s.prof.spread, z)
			});
		}
	}

	function paintSection() {
		if (!section || !scene) {
			return;
		}

		view = drawSection(canvas, section, {
			width,
			height: 300,
			zMin: Math.max(0, scene.prof.ref - 200),
			zMax: scene.prof.ref + 9500,
			max: wMax,
			alt
		});
	}

	function hover(e) {
		if (!section || !view) {
			return;
		}

		const d = view.dAt(e.offsetX);
		const z = view.zAt(e.offsetY);
		const s = section;
		const i = Math.round((d - s.dist[0]) / (s.dist[s.dist.length - 1] - s.dist[0]) * (s.dist.length - 1));
		const k = Math.round((z - s.z[0]) / (s.z[1] - s.z[0]));

		if (i < 0 || i >= s.dist.length || k < 0 || k >= s.z.length) {
			$$invalidate(16, tip = '');
			return;
		}

		$$invalidate(16, tip = z < s.elev[i]
		? `Terén ${Math.round(s.elev[i])} m n. m.`
		: `${Math.round(s.z[k])} m · ${num(s.w[i][k])} m/s · ${num(Math.abs(d))} km ${d >= 0 ? 'po větru' : 'proti větru'}${s.cloud[i][k] ? ' · vlnový mrak' : ''}`);
	}

	function pickTime(i) {
		if (data) {
			setTime(i);
			store.set('timestamp', data.ts[i]);
		}
	}

	function setTime(i) {
		if (i !== ti) {
			$$invalidate(2, ti = i);
			compute();
		}
	}

	const onTimestamp = t => {
		clearTimeout(timer);
		timer = setTimeout(() => data && !busy.startsWith('Stahuji') && setTime(nearest(data.ts, t)), 300);
	};

	const onClick = ({ lat, lon }) => {
		if (grid && scene) {
			const [x, y] = toCell(grid, lat, lon);
			const [a, b] = inner(N);

			if (x > a && x < b && y > a && y < b) {
				point = [x, y];
				redraw();
				return;
			}
		}

		load(lat, lon);
	};

	function recenter() {
		if (grid) {
			const p = fromCell(grid, point[0], point[1]);
			load(p.lat, p.lon);
		}
	}

	function exportKml() {
		if (!scene || !grid) {
			return;
		}

		const kml = buildKml(scene, grid, sink, `Horské vlny ${timeLabel}`);

		const href = URL.createObjectURL(new Blob([kml],
		{
				type: 'application/vnd.google-earth.kml+xml'
			}));

		const a = document.createElement('a');
		a.href = href;
		a.download = 'horske-vlny.kml';
		a.click();
		setTimeout(() => URL.revokeObjectURL(href), 10000);
	}

	const onopen = params => {
		const lat = Number(params?.lat);
		const lon = Number(params?.lon);

		if (params?.lat !== undefined && params?.lon !== undefined && isFinite(lat) && isFinite(lon)) {
			load(lat, lon);
		}
	};

	onMount(() => {
		singleclick.on(name, onClick);
		store.on('timestamp', onTimestamp);
	});

	onDestroy(() => {
		job++;
		solveJob++;
		clearTimeout(timer);
		clearTimeout(drawTimer);
		singleclick.off(name, onClick);
		store.off('timestamp', onTimestamp);
		clearMap();
	});

	const click_handler = () => bcast.emit('rqstOpen', 'menu');

	function select0_change_handler() {
		model = select_value(this);
		$$invalidate(7, model);
		$$invalidate(24, MODELS);
	}

	const change_handler = () => loc && load(loc.lat, loc.lon);

	function select1_change_handler() {
		layer = select_value(this);
		$$invalidate(8, layer);
		$$invalidate(25, LAYERS);
	}

	function input0_change_input_handler() {
		alt = to_number(this.value);
		$$invalidate(0, alt);
	}

	function input1_change_input_handler() {
		sink = to_number(this.value);
		$$invalidate(9, sink);
	}

	function canvas_1_binding($$value) {
		binding_callbacks[$$value ? 'unshift' : 'push'](() => {
			canvas = $$value;
			$$invalidate(3, canvas);
		});
	}

	const mouseleave_handler = () => $$invalidate(16, tip = '');

	function div2_elementresize_handler() {
		width = this.clientWidth;
		$$invalidate(4, width);
	}

	const click_handler_1 = s => pickTime(s.i);

	$$self.$$.update = () => {
		if ($$self.$$.dirty[0] & /*series*/ 32) {
			$$invalidate(6, seriesTop = Math.max(0, ...series.map(s => s.w)));
		}

		if ($$self.$$.dirty[0] & /*seriesTop*/ 64) {
			$$invalidate(22, seriesMax = Math.max(1, seriesTop));
		}

		if ($$self.$$.dirty[0] & /*ti*/ 4 | $$self.$$.dirty[1] & /*data*/ 32) {
			$$invalidate(20, timeLabel = data ? fmt(data.ts[ti]) : '');
		}

		if ($$self.$$.dirty[0] & /*alt, altMax*/ 3) {
			$$invalidate(21, altTop = Math.max(alt + 1000, altMax));
		}

		if ($$self.$$.dirty[0] & /*canvas, width*/ 24 | $$self.$$.dirty[1] & /*section*/ 64) {
			if (canvas && section && width) {
				paintSection();
			}
		}
	};

	return [
		alt,
		altMax,
		ti,
		canvas,
		width,
		series,
		seriesTop,
		model,
		layer,
		sink,
		altMin,
		busy,
		error,
		loc,
		scene,
		diag,
		tip,
		modelLabel,
		table,
		wMax,
		timeLabel,
		altTop,
		seriesMax,
		title,
		MODELS,
		LAYERS,
		num,
		fmt,
		load,
		redrawSoon,
		redraw,
		hover,
		pickTime,
		recenter,
		exportKml,
		onopen,
		data,
		section,
		click_handler,
		select0_change_handler,
		change_handler,
		select1_change_handler,
		input0_change_input_handler,
		input1_change_input_handler,
		canvas_1_binding,
		mouseleave_handler,
		div2_elementresize_handler,
		click_handler_1
	];
}

class Plugin extends SvelteComponent {
	constructor(options) {
		super();
		init(this, options, instance, create_fragment, safe_not_equal, { onopen: 35 }, add_css, [-1, -1, -1]);
	}

	get onopen() {
		return this.$$.ctx[35];
	}
}


// transformCode: Export statement was modified
export { __pluginConfig, Plugin as default };
//# sourceMappingURL=plugin.js.map
