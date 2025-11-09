// src/components/common/InputField.jsx
import React, { memo } from 'react';

const InputField = memo(({ name, type = "text", placeholder, value, onChange, label, min, step, required = false, ...props }) => {
  return (
    <div>
      {label && ( // Chỉ render label nếu có
        <label htmlFor={name} className="block text-sm font-medium text-slate-700 mb-1">
          {label}
        </label>
      )}
      <input
        type={type}
        id={name}
        name={name}
        placeholder={placeholder}
        className="w-full px-3 py-2 border border-slate-300 rounded-md shadow-sm focus:ring-indigo-500 focus:border-indigo-500 sm:text-sm disabled:bg-slate-50 disabled:text-slate-500 disabled:cursor-not-allowed"
        value={value}
        onChange={onChange}
        min={min}
        step={step}
        required={required && name !== 'search'} // required có thể truyền vào, mặc định là false
        {...props}
      />
    </div>
  );
});

InputField.displayName = 'InputField';

export default InputField;