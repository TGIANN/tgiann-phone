/** A file of the tgiann-phone resource (sounds/, emoji/): served next to the NUI page in game, copied next to the page
 *  in the website demo. */
export const resourceFile = (path: string) => (__PHONE_MOCK__ ? new URL(path, document.baseURI).href : `${window.location.origin}/${path}`);
