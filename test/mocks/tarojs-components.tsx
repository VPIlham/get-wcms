import type { ReactNode } from "react";

interface Props {
  children?: ReactNode;
  className?: string;
  style?: Record<string, unknown>;
  src?: string;
  onClick?: () => void;
  [key: string]: unknown;
}

export const Text = ({ children, className, style }: Props) => (
  <span className={className} style={style as never}>
    {children}
  </span>
);

export const View = ({ children, className, style, onClick }: Props) => (
  <div className={className} style={style as never} onClick={onClick}>
    {children}
  </div>
);

export const Image = ({ className, src }: Props) => <img className={className} src={src} alt="" />;

/** Meniru Taro Input: onInput menerima { detail: { value } }. */
export const Input = ({ className, value, placeholder, onInput }: Props) => (
  <input
    className={className}
    value={value as string}
    placeholder={placeholder as string}
    onChange={(e) => (onInput as (ev: { detail: { value: string } }) => void)?.({ detail: { value: e.target.value } })}
  />
);
