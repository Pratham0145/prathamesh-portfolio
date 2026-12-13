/**
 * Everything is on the default render layer. The objects that stand on the floor (the models, the opening core, their
 * lights) are also on this one, so the floor's mirror view and the shadow pass draw only them.
 */
export const REFLECTED_LAYER = 1;
