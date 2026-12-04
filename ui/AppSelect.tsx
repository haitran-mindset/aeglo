import {
  Children,
  isValidElement,
  type ReactNode,
  type ComponentProps,
} from "react";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./components/select";

// Keep option declarations beside their values while sharing one accessible picker.
export function AppSelect({
  value,
  onValueChange,
  children,
  optionIcons,
  ...props
}: {
  value: string | number;
  onValueChange: (value: string) => void;
  children: ReactNode;
  optionIcons?: Partial<Record<string, ReactNode>>;
} & Pick<
  ComponentProps<typeof SelectTrigger>,
  "aria-label" | "id" | "disabled" | "className"
> & { required?: boolean }) {
  const options = Children.toArray(children).flatMap((child) => {
    if (
      !isValidElement<{
        value?: string | number;
        children?: ReactNode;
        disabled?: boolean;
      }>(child)
    )
      return [];
    return [
      {
        value: String(child.props.value ?? child.props.children),
        label: child.props.children,
        disabled: child.props.disabled,
      },
    ];
  });
  // Radix reserves the empty value for its placeholder; encode values uniformly.
  const encode = (value: string | number) => `option:${value}`;
  const { required, disabled, ...triggerProps } = props;
  return (
    <Select
      value={value === "" ? "" : encode(value)}
      onValueChange={(next) => onValueChange(next.slice(7))}
      required={required}
      disabled={disabled}
    >
      <SelectTrigger {...triggerProps}>
        <SelectValue
          placeholder={options.find((option) => option.value === "")?.label}
        />
      </SelectTrigger>
      <SelectContent position="popper" align="start">
        <SelectGroup>
          {options.map((option) => (
            <SelectItem
              key={option.value}
              data-value={option.value}
              value={encode(option.value)}
              disabled={option.disabled}
            >
              {optionIcons?.[option.value] ? (
                <span className="select-option-label">
                  {optionIcons[option.value]}
                  <span>{option.label}</span>
                </span>
              ) : (
                option.label
              )}
            </SelectItem>
          ))}
        </SelectGroup>
      </SelectContent>
    </Select>
  );
}
