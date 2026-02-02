import * as React from "react";
import { cn } from "@/utils/cn";

export type ButtonVariant =
  | "primary"
  | "secondary"
  | "outline"
  | "ghost"
  | "danger"
  | "text"
  | "soft";

export type ButtonSize =
  | "xs"
  | "sm"
  | "md"
  | "lg"
  | "full";

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  isLoading?: boolean;
}

const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", isLoading, disabled, children, ...props }, ref) => {

    const baseStyles = "inline-flex items-center justify-center font-semibold transition-all active:scale-95 disabled:opacity-50 disabled:pointer-events-none disabled:active:scale-100 whitespace-nowrap overflow-hidden";

    // Default rounding can be overridden by className
    const roundingStyle = className?.includes("rounded") ? "" : (variant === "text" ? "" : "rounded-2xl");

    const variants: Record<ButtonVariant, string> = {
      primary: "bg-[#54738C] text-white hover:bg-[#435c70] shadow-sm",
      secondary: "bg-[#F4F7F8] text-gray-700 hover:bg-gray-200",
      outline: "border border-gray-200 bg-white text-gray-600 hover:bg-gray-50",
      ghost: "text-gray-500 hover:bg-gray-50",
      danger: "bg-[#F57F7A] text-white hover:bg-[#e46b66]",
      text: "text-[#54738C] hover:underline px-0",
      soft: "bg-[#54738C]/10 text-[#54738C] hover:bg-[#54738C]/20 border border-[#54738C]/5",
    };

    const sizes: Record<ButtonSize, string> = {
      xs: "px-3 py-1.5 text-[10px]",
      sm: "px-4 py-2 text-xs",
      md: "px-5 py-2.5 text-sm",
      lg: "px-6 py-3 text-base",
      full: "w-full py-3.5 text-base",
    };

    return (
      <button
        ref={ref}
        disabled={disabled || isLoading}
        className={cn(baseStyles, roundingStyle, variants[variant], sizes[size], className)}
        {...props}
      >
        {isLoading && (
          <div className="mr-2 animate-spin rounded-full h-4 w-4 border-b-2 border-current" />
        )}
        {children}
      </button>
    );
  }
);

Button.displayName = "Button";

export { Button };
