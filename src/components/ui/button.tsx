import React from "react";
import styles from "./button.module.css";

/**
 * primary: the one main action on a surface (amber).
 * secondary: neutral filled action.  ghost: low-emphasis / toolbar.
 * "default" and "outline" are kept as aliases of primary / secondary.
 */
type ButtonVariant = "primary" | "secondary" | "ghost" | "default" | "outline";
type ButtonSize = "sm" | "md" | "lg";

const cn = (...classes: Array<string | undefined | false>) => classes.filter(Boolean).join(" ");

const VARIANT_CLASS: Record<ButtonVariant, string> = {
  primary: styles.primary,
  default: styles.primary,
  secondary: styles.secondary,
  outline: styles.secondary,
  ghost: styles.ghost,
};

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: ButtonVariant;
  size?: ButtonSize;
  asChild?: boolean;
  unstyled?: boolean;
};

export const buttonClassName = (variant: ButtonVariant = "primary", size: ButtonSize = "md", className?: string) =>
  cn(styles.button, VARIANT_CLASS[variant], styles[size], className);

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", asChild = false, unstyled = false, children, ...props }, ref) => {
    const composedClassName = unstyled ? className : buttonClassName(variant, size, className);

    if (asChild && React.isValidElement(children)) {
      const child = children as React.ReactElement<{
        className?: string;
        [key: string]: unknown;
      }>;
      return React.cloneElement(child, {
        ...child.props,
        className: cn(child.props?.className, composedClassName),
      });
    }

    return (
      <button ref={ref} className={composedClassName} {...props}>
        {children}
      </button>
    );
  }
);

Button.displayName = "Button";

export { Button };
