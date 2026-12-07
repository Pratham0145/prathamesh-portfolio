/** Where the blog-writer agent publishes posts. Change these to point at another repo. */
export const OWNER = "Pratham0145";
export const REPO = "blog-writer-agent";
export const BRANCH = "main";
export const FOLDER = "posts";

export const RAW_BASE = `https://raw.githubusercontent.com/${OWNER}/${REPO}/${BRANCH}/${FOLDER}/`;
export const LIST_URL = `https://api.github.com/repos/${OWNER}/${REPO}/contents/${FOLDER}?ref=${BRANCH}`;
export const LIST_FALLBACK_URL = `https://data.jsdelivr.com/v1/packages/gh/${OWNER}/${REPO}@${BRANCH}?structure=flat`;
