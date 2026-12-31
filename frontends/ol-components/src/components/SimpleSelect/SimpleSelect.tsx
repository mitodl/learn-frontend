import React from "react"
import styled from "@emotion/styled"
import { Select } from "../SelectField/SelectField"
import { FormFieldWrapper } from "../FormHelpers/FormHelpers"
import type {
  SelectChangeEvent,
  SelectProps,
  SelectFieldProps,
} from "../SelectField/SelectField"
import { MenuItem } from "../MenuItem/MenuItem"

type SimpleSelectProps = Pick<
  SelectProps<string | string[]>,
  | "value"
  | "size"
  | "multiple"
  | "onChange"
  | "renderValue"
  | "className"
  | "name"
  /**
   * What the control is called. A combobox cannot take its name from its own
   * contents, and this one has no visible label to borrow -- it renders the
   * current selection and nothing else -- so without this it reaches a screen
   * reader unnamed.
   */
  | "aria-label"
  /**
   * The menu renders in a portal, outside anything a `styled()` on this can
   * reach, so a caller that needs to dress it says so here.
   */
  | "MenuProps"
  | "disabled"
  | "inputProps"
> & {
  /**
   * The options for the dropdown
   */
  options: SimpleSelectOption[]
}

interface SimpleSelectOption {
  /**
   * value for the dropdown option
   */
  value: string
  /**
   * label for the dropdown option
   */
  label: React.ReactNode
  disabled?: boolean
  "aria-describedby"?: string
}

/**
 * An input for selection via dropdown.
 */
const SimpleSelect: React.FC<SimpleSelectProps> = ({
  options,
  "aria-label": ariaLabel,
  ...others
}) => {
  return (
    <Select
      {...others}
      displayEmpty
      /**
       * Onto the element that carries `role="combobox"`, which is the one
       * that needs the name. Passed straight through, MUI puts it on the
       * root instead, where the role prohibits it and the combobox is left
       * unnamed either way.
       */
      SelectDisplayProps={ariaLabel ? { "aria-label": ariaLabel } : undefined}
    >
      {options.map(({ label, value, ...itemProps }) => (
        <MenuItem key={value} size={others.size} {...itemProps} value={value}>
          {label}
        </MenuItem>
      ))}
    </Select>
  )
}

type SimpleSelectFieldProps<V = unknown> = Pick<
  SelectFieldProps<V>,
  | "fullWidth"
  | "label"
  | "helpText"
  | "error"
  | "errorText"
  | "required"
  | "size"
  | "value"
  | "onChange"
  | "onOpen"
  | "onClose"
  | "name"
  | "className"
  | "renderValue"
  | "multiple"
  | "disabled"
  /**
   * Keeps the menu shut while leaving the field in the tab order, which
   * `disabled` does not. Pair with `aria-disabled` in `SelectDisplayProps`.
   */
  | "readOnly"
  | "SelectDisplayProps"
  | "MenuProps"
> & {
  /**
   * The options for the dropdown
   */
  options: SimpleSelectOption[]
  /**
   * The HTML `autocomplete` token browser autofill fills this field from,
   * e.g. `"country"`. Single-value fields only.
   */
  autoComplete?: React.SelectHTMLAttributes<HTMLSelectElement>["autoComplete"]
}

/**
 * Visually hidden; it exists only for browser autofill. Pinned to a corner of
 * the field's root, its containing block, so it scrolls with the field. Laid
 * out against a more distant ancestor, it can sit past that ancestor's edge
 * and give it a scrollbar.
 */
const AutofillSelect = styled.select({
  position: "absolute",
  top: 0,
  left: 0,
  width: "1px",
  height: "1px",
  padding: 0,
  border: 0,
  overflow: "hidden",
  clipPath: "inset(50%)",
  whiteSpace: "nowrap",
  pointerEvents: "none",
})

/**
 * A form field for text input via select dropdowns. Supports labels, help text,
 * error text, and start/end adornments.
 */
const SimpleSelectField = function <V = unknown>({
  options,
  autoComplete,
  label,
  required,
  className,
  fullWidth,
  error,
  errorText,
  helpText,
  ...others
}: SimpleSelectFieldProps<V>) {
  /**
   * Reports an autofilled option through `onChange`, shaped like the event
   * MUI's Select emits: a target carrying the field's name and new value.
   */
  const handleAutofill = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const autofilled = new Event("change")
    Object.defineProperty(autofilled, "target", {
      value: { name: others.name ?? "", value: event.target.value as V },
    })
    others.onChange?.(autofilled as SelectChangeEvent<V>, null)
  }
  return (
    <FormFieldWrapper
      label={label}
      required={required}
      className={className}
      fullWidth={fullWidth}
      error={error}
      errorText={errorText}
      helpText={helpText}
    >
      {(childProps) => (
        <>
          <Select displayEmpty label={label} {...childProps} {...others}>
            {options.map(({ value, label, ...itemProps }) => (
              <MenuItem
                size={others.size}
                value={value}
                key={value}
                {...itemProps}
              >
                {label}
              </MenuItem>
            ))}
          </Select>
          {autoComplete ? (
            /**
             * Autofill can't operate the custom dropdown above, so a native
             * <select> takes the fill. MUI's own hidden <input> doesn't
             * serve: Firefox skips invisible inputs but fills invisible
             * selects, which is how it supports custom dropdowns. A <select>
             * also lets the browser match a saved value to an option by its
             * label ("MA" or "Massachusetts" to the option labelled
             * "Massachusetts").
             */
            <AutofillSelect
              autoComplete={autoComplete}
              value={typeof others.value === "string" ? others.value : ""}
              onChange={handleAutofill}
              disabled={others.disabled || others.readOnly}
              aria-hidden
              tabIndex={-1}
            >
              {/* Disabled so a fill can't choose it and empty the field. */}
              <option value="" disabled>
                None
              </option>
              {options
                // An empty-valued option is a placeholder, which "None" covers.
                .filter(({ value }) => value !== "")
                .map(({ value, label, disabled }) => (
                  <option key={value} value={value} disabled={disabled}>
                    {typeof label === "string" ? label : value}
                  </option>
                ))}
            </AutofillSelect>
          ) : null}
        </>
      )}
    </FormFieldWrapper>
  )
}

export { SimpleSelect, SimpleSelectField }
export type { SimpleSelectProps, SimpleSelectFieldProps, SimpleSelectOption }
