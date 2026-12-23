import type { ComponentProps } from "react";
import { toHash } from "./next-navigation";

export default function Link({ href, ...props }: ComponentProps<"a">) {
  return <a href={toHash(href ?? "/")} {...props} />;
}
