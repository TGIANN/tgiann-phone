import { useCallback, type ComponentPropsWithoutRef, type ElementType, type Ref } from "react";
import { cn } from "@/lib/utils";
import { useTgiGlass, type TgiGlassOptions } from "@/components/glass/useTgiGlass";

type OwnProps<T extends ElementType> = TgiGlassOptions & {
  as?: T;
  ref?: Ref<HTMLElement>;
};

export type TgiGlassProps<T extends ElementType = "div"> = OwnProps<T> & Omit<ComponentPropsWithoutRef<T>, keyof OwnProps<T>>;

/**
 * Frosted glass that also bends the backdrop at its rim (SVG displacement) with an optional color split. Only the
 * backdrop is drawn here; tint, rim light and radius come from the element's own classes. Refraction drops to plain
 * blur while the content behind moves and the whole backdrop goes away off screen (glassRuntime).
 */
export function TgiGlass<T extends ElementType = "div">({
  as,
  blur,
  scale,
  chroma,
  radius,
  enabled,
  rim,
  className,
  ref,
  ...rest
}: TgiGlassProps<T>) {
  const Tag: ElementType = as ?? "div";
  const glassRef = useTgiGlass({ blur, scale, chroma, radius, enabled, rim });
  const setRef = useCallback(
    (el: HTMLElement | null) => {
      glassRef(el);
      if (typeof ref === "function") ref(el);
      else if (ref) (ref as { current: HTMLElement | null }).current = el;
    },
    [glassRef, ref],
  );
  return <Tag ref={setRef} className={cn("tgi-glass", className)} {...rest} />;
}
