// Workaround for iOS 26/27 Home Screen PWA top-edge blur (credits: knowler/fuck-you-too-apple-element).
// Showing an invisible, inert manual popover creates a top-layer ::backdrop that suppresses the blur.

export interface PopoverCapableElement {
  popover: string | null;
  inert: boolean;
  className: string;
  setAttribute(name: string, value: string): void;
  showPopover(): void;
  hidePopover(): void;
  matches(selector: string): boolean;
}

/**
 * Check whether an element supports the native HTML Popover API.
 * Example: `if (supportsNativePopover(el)) { activateIosBlurWorkaround(el); }`
 */
export function supportsNativePopover(
  element: unknown
): element is PopoverCapableElement {
  if (typeof element !== "object" || element === null) {
    return false;
  }
  const candidate = element as Partial<PopoverCapableElement>;
  return (
    typeof candidate.showPopover === "function" &&
    typeof candidate.hidePopover === "function"
  );
}

/**
 * Configure and show an invisible, inert manual popover to suppress iOS PWA top blur.
 * Example: `activateIosBlurWorkaround(el);`
 */
export function activateIosBlurWorkaround(element: PopoverCapableElement): boolean {
  element.className = "ios-blur-guard";
  element.popover = "manual";
  element.inert = true;
  element.setAttribute("aria-hidden", "true");
  try {
    element.showPopover();
    return true;
  } catch {
    return false;
  }
}

/**
 * Mount the iOS Home Screen PWA top-blur workaround into the document body.
 * Example: `mountIosBlurWorkaround(document);`
 */
export function mountIosBlurWorkaround(doc: Document): void {
  if (!doc.body || !Object.hasOwn(HTMLElement.prototype, "popover")) {
    return;
  }
  const guard = doc.createElement("div");
  if (!supportsNativePopover(guard)) {
    return;
  }
  doc.body.appendChild(guard);
  activateIosBlurWorkaround(guard);
}
