import assert from "node:assert/strict";
import test from "node:test";
import {
  activateIosBlurWorkaround,
  supportsNativePopover,
  type PopoverCapableElement
} from "../src/client/iosBlurWorkaround.js";

class FakePopoverElement implements PopoverCapableElement {
  public popover: string | null = null;
  public inert = false;
  public className = "";
  public attributes = new Map<string, string>();
  public isOpen = false;
  public shouldThrowOnShow = false;

  setAttribute(name: string, value: string): void {
    this.attributes.set(name, value);
  }

  showPopover(): void {
    if (this.shouldThrowOnShow) {
      throw new Error("Unsupported popover state");
    }
    this.isOpen = true;
  }

  hidePopover(): void {
    this.isOpen = false;
  }

  matches(selector: string): boolean {
    return selector === ":popover-open" && this.isOpen;
  }
}

test("supportsNativePopover detects popover-capable elements safely", () => {
  assert.equal(supportsNativePopover(null), false);
  assert.equal(supportsNativePopover({}), false);
  assert.equal(supportsNativePopover(new FakePopoverElement()), true);
});

test("activateIosBlurWorkaround configures inert manual popover and handles errors", () => {
  const fake = new FakePopoverElement();
  const ok = activateIosBlurWorkaround(fake);

  assert.equal(ok, true);
  assert.equal(fake.className, "ios-blur-guard");
  assert.equal(fake.popover, "manual");
  assert.equal(fake.inert, true);
  assert.equal(fake.attributes.get("aria-hidden"), "true");
  assert.equal(fake.isOpen, true);

  const failing = new FakePopoverElement();
  failing.shouldThrowOnShow = true;
  assert.equal(activateIosBlurWorkaround(failing), false);
});
