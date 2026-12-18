import Select from 'react-select';
import AsyncSelect from 'react-select/async';
import { useI18n } from '@/lib/i18n';

const customStyles = {
    control: (base, state) => ({
        ...base,
        minHeight: '42px',
        backgroundColor: 'var(--color-surface)',
        borderColor: state.isFocused ? 'var(--color-primary)' : 'var(--color-border)',
        borderRadius: '0.5rem',
        boxShadow: state.isFocused ? '0 0 0 1px var(--color-primary)' : 'none',
        '&:hover': {
            borderColor: 'var(--color-primary)',
        },
    }),
    menu: (base) => ({
        ...base,
        backgroundColor: 'var(--color-surface)',
        border: '1px solid var(--color-border)',
        borderRadius: '0.5rem',
        zIndex: 60,
    }),
    menuPortal: (base) => ({
        ...base,
        zIndex: 9999,
    }),
    option: (base, state) => ({
        ...base,
        backgroundColor: state.isSelected
            ? 'var(--color-primary)'
            : state.isFocused
                ? 'var(--color-bg)'
                : 'var(--color-surface)',
        color: state.isSelected ? 'var(--color-primary-foreground)' : 'var(--color-text)',
        cursor: 'pointer',
    }),
    singleValue: (base) => ({
        ...base,
        color: 'var(--color-text)',
    }),
    input: (base) => ({
        ...base,
        color: 'var(--color-text)',
    }),
    placeholder: (base) => ({
        ...base,
        color: 'var(--color-text-muted)',
        fontSize: '0.875rem',
    }),
    multiValue: (base) => ({
        ...base,
        backgroundColor: 'var(--color-bg)',
        border: '1px solid var(--color-border)',
        borderRadius: '0.375rem',
    }),
    multiValueLabel: (base) => ({
        ...base,
        color: 'var(--color-text)',
        fontSize: '0.8125rem',
    }),
    multiValueRemove: (base) => ({
        ...base,
        color: 'var(--color-text-muted)',
        '&:hover': {
            backgroundColor: 'var(--color-danger)',
            color: '#FFFFFF',
        },
    }),
};

export default function SelectInput({
    async = false,
    placeholder,
    noOptionsMessage,
    loadingMessage,
    className = '',
    ...props
}) {
    const { isRtl, t } = useI18n();
    const Component = async ? AsyncSelect : Select;

    return (
        <Component
            isRtl={isRtl}
            placeholder={placeholder ?? t('اختر...', 'Select...')}
            noOptionsMessage={noOptionsMessage ?? (() => t('لا توجد نتائج', 'No options found'))}
            loadingMessage={loadingMessage ?? (() => t('جاري التحميل...', 'Loading...'))}
            styles={customStyles}
            className={className}
            classNamePrefix="store-select"
            {...props}
        />
    );
}
