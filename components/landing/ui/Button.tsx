import Link from "next/link";

type Variant = "primary" | "secondary";
type Size = "md" | "lg";

const variantClasses: Record<Variant, string> = {
  primary: "bg-violet-strong text-white hover:bg-violet-deep",
  secondary:
    "border border-charcoal/25 bg-white text-charcoal hover:border-violet-strong hover:text-violet-deep",
};

const sizeClasses: Record<Size, string> = {
  md: "px-5 py-2.5 text-sm",
  lg: "px-7 py-3.5 text-base",
};

/** The same look for elements that can't be a <Button> (TryDemoButton). */
export function buttonClasses(variant: Variant, size: Size): string {
  return `inline-flex items-center justify-center gap-2 rounded-full font-medium transition-colors duration-200 ${variantClasses[variant]} ${sizeClasses[size]}`;
}

type CommonProps = {
  children: React.ReactNode;
  variant?: Variant;
  size?: Size;
  className?: string;
};

type ButtonAsLink = CommonProps & {
  href: string;
  onClick?: () => void;
  type?: never;
};

type ButtonAsButton = CommonProps & {
  href?: never;
  onClick?: () => void;
  type?: "button" | "submit";
};

export default function Button(props: ButtonAsLink | ButtonAsButton) {
  const {
    children,
    variant = "primary",
    size = "md",
    className = "",
  } = props;

  const classes = `${buttonClasses(variant, size)} ${className}`;

  if ("href" in props && props.href) {
    return (
      <Link href={props.href} className={classes} onClick={props.onClick}>
        {children}
      </Link>
    );
  }

  const buttonProps = props as ButtonAsButton;

  return (
    <button
      type={buttonProps.type ?? "button"}
      onClick={buttonProps.onClick}
      className={classes}
    >
      {children}
    </button>
  );
}
