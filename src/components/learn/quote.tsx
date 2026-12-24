import { cx } from "@/components/ui";

export function Arabic({ children, large }: { children: string; large?: boolean }) {
  return <p lang="ar" dir="rtl" className={cx("text-pretty font-arabic text-arabic", large && "sm:text-[1.625rem]")}>{children}</p>;
}
