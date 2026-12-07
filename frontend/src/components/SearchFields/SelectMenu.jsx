import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCheck, faChevronDown } from '@fortawesome/free-solid-svg-icons';
import { useDismiss } from '../../hooks/useDismiss.js';
import { normalizeSearchText } from '../../utils/text.js';
import './SearchFields.css';

// Khoảng nghỉ giữa hai phím để vẫn tính là gõ tiếp một tên (giống ô chọn gốc của trình duyệt)
const TYPEAHEAD_RESET = 700;

// Ô chọn một giá trị thay cho <select> gốc của trình duyệt, để mọi ô thả xuống cùng kiểu với các ô tìm kiếm.
// options: [{ value, label, icon?, iconClassName?, meta? }]. renderValue: nội dung hiện trên nút khi đóng.
// onOpen (trang chủ): cuộn ô lên đầu màn hình để bảng mở ra không bị khuất
const SelectMenu = ({
  id,
  value,
  options,
  onChange,
  onOpen,
  listLabel,
  leadingIcon,
  renderValue = (option) => option.label,
  className = '',
  triggerClassName = 'input',
  panelClassName = '',
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const [active, setActive] = useState(0);
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const pointerRef = useRef(null);
  const typeaheadRef = useRef({ text: '', timer: null });
  const listId = useId();

  const selectedIndex = Math.max(
    options.findIndex((option) => option.value === value),
    0,
  );

  const close = useCallback((closeOptions) => {
    setIsOpen(false);
    if (closeOptions?.restoreFocus) triggerRef.current?.focus();
  }, []);
  useDismiss(rootRef, isOpen, close);

  // Danh sách dài phải cuộn trong bảng: dòng đang chọn bằng phím luôn nằm trong tầm nhìn
  useEffect(() => {
    if (isOpen) document.getElementById(`${listId}-${active}`)?.scrollIntoView({ block: 'nearest' });
  }, [isOpen, active, listId]);

  useEffect(() => () => clearTimeout(typeaheadRef.current.timer), []);

  const open = (index = selectedIndex) => {
    setActive(index);
    setIsOpen(true);
    onOpen?.(rootRef.current);
  };

  // Gõ chữ đầu tên để nhảy tới một dòng, không dấu cũng được ("ha" ra Hà Nội)
  const jumpByTyping = (key) => {
    const typeahead = typeaheadRef.current;
    clearTimeout(typeahead.timer);
    typeahead.text += normalizeSearchText(key);
    typeahead.timer = setTimeout(() => {
      typeahead.text = '';
    }, TYPEAHEAD_RESET);
    const index = options.findIndex((option) => normalizeSearchText(option.label).startsWith(typeahead.text));
    if (index < 0) return;
    if (isOpen) setActive(index);
    else open(index);
  };

  const choose = (option) => {
    onChange(option.value);
    close({ restoreFocus: true });
  };

  const handleKeyDown = (event) => {
    const isTyping = typeaheadRef.current.text !== '';
    if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey && (event.key !== ' ' || isTyping)) {
      event.preventDefault();
      jumpByTyping(event.key);
      return;
    }
    if (!isOpen) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(event.key)) {
        event.preventDefault();
        open();
      }
      return;
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      const step = event.key === 'ArrowDown' ? 1 : -1;
      setActive((index) => (index + step + options.length) % options.length);
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      choose(options[active]);
    } else if (event.key === 'Tab') {
      close();
    }
  };

  return (
    <div className={`search-field ${className}`} ref={rootRef}>
      {leadingIcon && <FontAwesomeIcon icon={leadingIcon} className="search-field__icon" />}
      <button
        ref={triggerRef}
        id={id}
        type="button"
        className={`${triggerClassName} select-field__trigger`}
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        aria-controls={isOpen ? listId : undefined}
        aria-activedescendant={isOpen ? `${listId}-${active}` : undefined}
        aria-label={listLabel}
        onClick={() => (isOpen ? close() : open())}
        onKeyDown={handleKeyDown}
      >
        <span className="select-field__value">{renderValue(options[selectedIndex])}</span>
        <FontAwesomeIcon icon={faChevronDown} className={`select-field__caret${isOpen ? ' select-field__caret--open' : ''}`} />
      </button>

      {isOpen && (
        <ul className={`search-popover select-field__panel ${panelClassName}`} role="listbox" id={listId} aria-label={listLabel}>
          {options.map((option, index) => {
            const isSelected = index === selectedIndex;
            return (
              <li
                key={option.value || 'all'}
                id={`${listId}-${index}`}
                role="option"
                aria-selected={isSelected}
                className={`select-field__option${index === active ? ' select-field__option--active' : ''}${
                  isSelected ? ' select-field__option--selected' : ''
                }`}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => choose(option)}
                // Trang vừa tự cuộn thì bảng trượt tới dưới con trỏ đứng yên; chỉ đổi dòng khi chuột thật sự di chuyển
                onMouseMove={(event) => {
                  const pointer = `${event.screenX},${event.screenY}`;
                  if (pointer === pointerRef.current) return;
                  pointerRef.current = pointer;
                  setActive(index);
                }}
              >
                {option.icon && (
                  <span className={`select-field__icon ${option.iconClassName ?? ''}`}>
                    <FontAwesomeIcon icon={option.icon} />
                  </span>
                )}
                <span className="select-field__text">
                  <span className="select-field__label">{option.label}</span>
                  {option.meta && <span className="select-field__meta">{option.meta}</span>}
                </span>
                {isSelected && <FontAwesomeIcon icon={faCheck} className="select-field__check" />}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

export default SelectMenu;
