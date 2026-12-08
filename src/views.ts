// The views EDGEdirector registers, in the order package.json lists them under its activity bar
// container. A unit test checks the two agree.

/** The view ids, as package.json's `contributes.views.edgedirector` names them. */
export const VIEWS = ["edgedirector.desk", "edgedirector.project", "edgedirector.library", "edgedirector.sets", "edgedirector.animations"] as const;
