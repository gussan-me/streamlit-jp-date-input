import { FrontendRendererArgs } from "@streamlit/component-v2-lib";
import {
  CSSProperties,
  FC,
  ReactElement,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

export type JpCalendarStateShape = {
  date: string | null;
};

export type JpCalendarDataShape = {
  label: string;
  value: string | null;
  min_date: string | null;
  max_date: string | null;
};

export type JpCalendarProps = Pick<
  FrontendRendererArgs<JpCalendarStateShape, JpCalendarDataShape>,
  "setStateValue"
> &
  JpCalendarDataShape;

const WEEKDAYS = ["日", "月", "火", "水", "木", "金", "土"];
const POPUP_WIDTH = 280;
const ITEM_HEIGHT = 32;
const VISIBLE_ITEMS = 5;

/** RGB/HEX 文字列から相対輝度 (0〜1) を返す */
const getColorLuminance = (color: string): number => {
  const rgb = color.match(/\d+/g);
  if (!rgb || rgb.length < 3) return 0.5;
  const [r, g, b] = rgb.map((v) => parseInt(v) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

function parseDate(dateStr: string | null): Date | null {
  if (!dateStr) return null;
  const [year, month, day] = dateStr.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function formatDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatDisplayDate(dateStr: string | null): string {
  if (!dateStr) return "";
  const [year, month, day] = dateStr.split("-");
  return `${year}/${month}/${day}`;
}

// 状態・propsに依存しない静的スタイル
const containerStyle: CSSProperties = {
  fontFamily: "var(--st-font-family-sans-serif)",
  fontSize: "var(--st-font-size-base)",
  color: "var(--st-text-color)",
};

const labelStyle: CSSProperties = {
  display: "block",
  marginBottom: "4px",
  fontSize: "0.875rem",
  fontWeight: 400,
  color: "var(--st-text-color)",
  lineHeight: 1.6,
};

const navBtnStyle: CSSProperties = {
  background: "none",
  border: "none",
  cursor: "pointer",
  color: "var(--st-text-color)",
  fontSize: "16px",
  padding: "4px 8px",
  borderRadius: "4px",
  lineHeight: 1,
};

const weekdayGridStyle: CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(7, 1fr)",
  gap: "2px",
  marginBottom: "4px",
};

const weekdayCellStyle: CSSProperties = {
  textAlign: "center",
  fontSize: "0.8em",
  color: "var(--st-gray-text-color)",
  padding: "4px 0",
  fontWeight: 600,
};


const dayGridStyle: CSSProperties = {
  display: "grid",
  gridTemplateColumns: "repeat(7, 1fr)",
  gap: "2px",
};

const calendarBodyStyle: CSSProperties = {
  padding: "8px 12px 12px",
};

const getDayCellStyle = (isSelected: boolean, disabled: boolean): CSSProperties => ({
  textAlign: "center",
  padding: "4px 2px",
  borderRadius: "50%",
  cursor: disabled ? "not-allowed" : "pointer",
  backgroundColor: isSelected ? "var(--st-primary-color)" : "transparent",
  color: disabled
    ? "var(--st-gray-color)"
    : isSelected
      ? "white"
      : "var(--st-text-color)",
  border: "1px solid transparent",
  opacity: disabled ? 0.4 : 1,
  fontSize: "var(--st-font-size-base)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  aspectRatio: "1",
  margin: "auto",
  width: "28px",
  height: "28px",
});

// ScrollPicker コンポーネント
type ScrollPickerProps = {
  items: { label: string; value: number }[];
  value: number;
  isOpen: boolean;
  onToggle: () => void;
  onChange: (value: number) => void;
  btnRef: React.RefObject<HTMLButtonElement>;
  listRef: React.RefObject<HTMLDivElement>;
  headerBgColor: string;
};

const ScrollPicker: FC<ScrollPickerProps> = ({
  items,
  value,
  isOpen,
  onToggle,
  onChange,
  btnRef,
  listRef,
  headerBgColor,
}) => {
  const selectedItem = items.find((it) => it.value === value);

  // ピッカーが開いた時に選択アイテムへスクロール
  useEffect(() => {
    if (isOpen && listRef.current) {
      const idx = items.findIndex((it) => it.value === value);
      if (idx >= 0) {
        listRef.current.scrollTop = idx * ITEM_HEIGHT - ITEM_HEIGHT * 2;
      }
    }
  }, [isOpen]);

  const pickerBtnStyle: CSSProperties = {
    background: "none",
    border: "none",
    cursor: "pointer",
    color: "var(--st-text-color)",
    fontFamily: "var(--st-font-family-sans-serif)",
    fontSize: "var(--st-font-size-base)",
    fontWeight: "bold",
    padding: "2px 6px",
    borderRadius: "4px",
    display: "flex",
    alignItems: "center",
    gap: "2px",
  };

  const listStyle: CSSProperties = {
    position: "absolute",
    top: btnRef.current
      ? btnRef.current.offsetTop + btnRef.current.offsetHeight + 2
      : 36,
    left: btnRef.current ? btnRef.current.offsetLeft : 0,
    zIndex: 10000,
    backgroundColor: headerBgColor,
    border: "1px solid var(--st-widget-border-color)",
    borderRadius: "6px",
    boxShadow: "0 4px 12px rgba(0,0,0,0.15)",
    overflowY: "auto",
    height: `${ITEM_HEIGHT * VISIBLE_ITEMS}px`,
    minWidth: `${btnRef.current?.offsetWidth ?? 60}px`,
  };

  return (
    <div style={{ position: "relative", display: "inline-block" }}>
      <button
        ref={btnRef}
        style={pickerBtnStyle}
        onClick={(e) => {
          e.stopPropagation();
          onToggle();
        }}
        type="button"
      >
        {selectedItem?.label ?? ""}
        <span style={{ fontSize: "0.7em", opacity: 0.7 }}>▼</span>
      </button>
      {isOpen && (
        <div ref={listRef} style={listStyle}>
          {items.map((item) => {
            const isSelected = item.value === value;
            return (
              <div
                key={item.value}
                style={{
                  height: `${ITEM_HEIGHT}px`,
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  cursor: "pointer",
                  backgroundColor: isSelected
                    ? "var(--st-primary-color)"
                    : "transparent",
                  color: isSelected ? "white" : "var(--st-text-color)",
                  fontWeight: isSelected ? "bold" : "normal",
                  fontSize: "var(--st-font-size-base)",
                  padding: "0 12px",
                  whiteSpace: "nowrap",
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  onChange(item.value);
                }}
              >
                {item.label}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

const JpCalendarComponent: FC<JpCalendarProps> = ({
  label,
  value,
  min_date,
  max_date,
  setStateValue,
}): ReactElement => {
  const todayRef = useRef<Date>(new Date());
  const today = todayRef.current;
  const initialDate = parseDate(value);

  const [selectedDate, setSelectedDate] = useState<string | null>(value);
  const [isOpen, setIsOpen] = useState(false);
  const [viewYear, setViewYear] = useState(
    initialDate?.getFullYear() ?? today.getFullYear()
  );
  const [viewMonth, setViewMonth] = useState(
    initialDate ? initialDate.getMonth() + 1 : today.getMonth() + 1
  );
  const [isMonthPickerOpen, setIsMonthPickerOpen] = useState(false);
  const [isYearPickerOpen, setIsYearPickerOpen] = useState(false);

  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLDivElement>(null);
  const prevValueRef = useRef<string | null>(value);

  const [popupPos, setPopupPos] = useState({ top: 0, left: 0 });
  const [popupBgColor, setPopupBgColor] = useState("var(--st-background-color)");
  const [headerBgColor, setHeaderBgColor] = useState("var(--st-secondary-background-color)");

  const monthBtnRef = useRef<HTMLButtonElement>(null);
  const yearBtnRef = useRef<HTMLButtonElement>(null);
  const monthListRef = useRef<HTMLDivElement>(null);
  const yearListRef = useRef<HTMLDivElement>(null);

  // マウント後に CSS 変数の実際の値を読み取り、明るい方をポップアップ本体に使用
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const style = getComputedStyle(el);
    const bg = style.getPropertyValue("--st-background-color").trim();
    const secBg = style.getPropertyValue("--st-secondary-background-color").trim();
    if (getColorLuminance(bg) >= getColorLuminance(secBg)) {
      setPopupBgColor("var(--st-background-color)");
      setHeaderBgColor("var(--st-secondary-background-color)");
    } else {
      setPopupBgColor("var(--st-secondary-background-color)");
      setHeaderBgColor("var(--st-background-color)");
    }
  }, []);

  // Python 側の value が変わった場合のみローカル状態をリセット
  useEffect(() => {
    if (prevValueRef.current !== value) {
      prevValueRef.current = value;
      setSelectedDate(value);
      if (value) {
        const d = parseDate(value);
        if (d) {
          setViewYear(d.getFullYear());
          setViewMonth(d.getMonth() + 1);
        }
      }
    }
  }, [value]);

  // カレンダー外クリック・スクロールで閉じる
  useEffect(() => {
    const handleMouseDown = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !e.composedPath().includes(containerRef.current)
      ) {
        setIsOpen(false);
        setIsMonthPickerOpen(false);
        setIsYearPickerOpen(false);
      }
    };
    const handleScroll = () => {
      setIsOpen(false);
      setIsMonthPickerOpen(false);
      setIsYearPickerOpen(false);
    };
    if (isOpen) {
      document.addEventListener("mousedown", handleMouseDown);
      window.addEventListener("scroll", handleScroll, { capture: true, passive: true });
    }
    return () => {
      document.removeEventListener("mousedown", handleMouseDown);
      window.removeEventListener("scroll", handleScroll, { capture: true });
    };
  }, [isOpen]);

  const handleToggle = () => {
    if (!isOpen && inputRef.current) {
      const rect = inputRef.current.getBoundingClientRect();
      let left = rect.left;
      if (left + POPUP_WIDTH > window.innerWidth) {
        left = rect.right - POPUP_WIDTH;
      }
      setPopupPos({ top: rect.bottom + 4, left });
    }
    setIsOpen((prev) => !prev);
    setIsMonthPickerOpen(false);
    setIsYearPickerOpen(false);
  };

  const handlePrevMonth = useCallback(() => {
    if (viewMonth === 1) {
      setViewYear((y) => y - 1);
      setViewMonth(12);
    } else {
      setViewMonth((m) => m - 1);
    }
  }, [viewMonth]);

  const handleNextMonth = useCallback(() => {
    if (viewMonth === 12) {
      setViewYear((y) => y + 1);
      setViewMonth(1);
    } else {
      setViewMonth((m) => m + 1);
    }
  }, [viewMonth]);

  const handleSelectDate = useCallback(
    (year: number, month: number, day: number) => {
      const dateStr = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      setSelectedDate(dateStr);
      setStateValue("date", dateStr);
      setIsOpen(false);
    },
    [setStateValue]
  );

  const todayStr = formatDate(today);
  const minDate = parseDate(min_date);
  const maxDate = parseDate(max_date);

  // 月・年のリスト生成
  const monthItems = Array.from({ length: 12 }, (_, i) => ({
    label: `${i + 1}月`,
    value: i + 1,
  }));

  const selectedYear = parseDate(selectedDate)?.getFullYear();
  const minYear = Math.min(
    today.getFullYear() - 10,
    minDate ? minDate.getFullYear() : today.getFullYear() - 10,
    selectedYear ?? today.getFullYear() - 10
  );
  const maxYear = Math.max(
    today.getFullYear() + 10,
    maxDate ? maxDate.getFullYear() : today.getFullYear() + 10,
    selectedYear ?? today.getFullYear() + 10
  );
  const yearItems = Array.from(
    { length: maxYear - minYear + 1 },
    (_, i) => ({ label: `${minYear + i}年`, value: minYear + i })
  );

  // カレンダーグリッド: 月初の曜日オフセット計算
  const firstDay = new Date(viewYear, viewMonth - 1, 1).getDay(); // 0=日
  const daysInMonth = new Date(viewYear, viewMonth, 0).getDate();
  // 42マス (6行×7列)
  const cells: (number | null)[] = Array(42).fill(null);
  for (let i = 0; i < daysInMonth; i++) {
    cells[firstDay + i] = i + 1;
  }

  const isDisabled = (year: number, month: number, day: number): boolean => {
    const d = new Date(year, month - 1, day);
    if (minDate && d < minDate) return true;
    if (maxDate && d > maxDate) return true;
    return false;
  };

  const inputStyle: CSSProperties = {
    width: "100%",
    boxSizing: "border-box",
    padding: "6px 12px",
    border: `1px solid ${isOpen ? "var(--st-primary-color)" : "transparent"}`,
    borderRadius: "0.5rem",
    backgroundColor: "var(--st-secondary-background-color)",
    color: "var(--st-text-color)",
    fontFamily: "var(--st-font-family-sans-serif)",
    fontSize: "var(--st-font-size-base)",
    cursor: "pointer",
    outline: "none",
    lineHeight: 1.6,
  };

  const popupStyle: CSSProperties = {
    position: "fixed",
    top: `${popupPos.top}px`,
    left: `${popupPos.left}px`,
    zIndex: 9999,
    backgroundColor: popupBgColor,
    border: "1px solid var(--st-widget-border-color)",
    borderRadius: "0.5rem",
    boxShadow: "0 4px 12px rgba(0, 0, 0, 0.15)",
    padding: 0,
    overflow: "hidden",
    width: `${POPUP_WIDTH}px`,
    userSelect: "none",
  };

  const headerStyle: CSSProperties = {
    display: "flex",
    flexDirection: "column",
    padding: "6px 12px 0",
    backgroundColor: headerBgColor,
    borderRadius: "0.5rem 0.5rem 0 0",
    position: "relative",
  };

  return (
    <div ref={containerRef} style={containerStyle}>
      {label && <span style={labelStyle}>{label}</span>}
      <div
        ref={inputRef}
        style={inputStyle}
        onClick={handleToggle}
        role="button"
        tabIndex={0}
        aria-expanded={isOpen}
        aria-haspopup="dialog"
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") handleToggle();
        }}
      >
        {selectedDate
          ? formatDisplayDate(selectedDate)
          : <span style={{ opacity: 0.4 }}>日付を選択</span>
        }
      </div>
      {isOpen && (
        <div style={popupStyle} role="dialog" aria-label="日付選択">
          <div style={headerStyle}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
              <button
                style={navBtnStyle}
                onClick={handlePrevMonth}
                type="button"
                aria-label="前の月"
              >
                ‹
              </button>
              <div style={{ display: "flex", gap: "4px", alignItems: "center" }}>
                <ScrollPicker
                  items={monthItems}
                  value={viewMonth}
                  isOpen={isMonthPickerOpen}
                  onToggle={() => {
                    setIsMonthPickerOpen((prev) => !prev);
                    setIsYearPickerOpen(false);
                  }}
                  onChange={(v) => {
                    setViewMonth(v);
                    setIsMonthPickerOpen(false);
                  }}
                  btnRef={monthBtnRef}
                  listRef={monthListRef}
                  headerBgColor={popupBgColor}
                />
                <ScrollPicker
                  items={yearItems}
                  value={viewYear}
                  isOpen={isYearPickerOpen}
                  onToggle={() => {
                    setIsYearPickerOpen((prev) => !prev);
                    setIsMonthPickerOpen(false);
                  }}
                  onChange={(v) => {
                    setViewYear(v);
                    setIsYearPickerOpen(false);
                  }}
                  btnRef={yearBtnRef}
                  listRef={yearListRef}
                  headerBgColor={popupBgColor}
                />
              </div>
              <button
                style={navBtnStyle}
                onClick={handleNextMonth}
                type="button"
                aria-label="次の月"
              >
                ›
              </button>
            </div>
            <div style={weekdayGridStyle}>
              {WEEKDAYS.map((wd) => (
                <div key={wd} style={weekdayCellStyle}>
                  {wd}
                </div>
              ))}
            </div>
          </div>
          <div style={calendarBodyStyle}>
          <div style={dayGridStyle}>
            {cells.map((day, idx) => {
              if (day === null) {
                return <div key={idx} />;
              }
              const dateStr = `${viewYear}-${String(viewMonth).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
              const isSelected = dateStr === selectedDate;
              const disabled = isDisabled(viewYear, viewMonth, day);

              return (
                <div
                  key={idx}
                  style={getDayCellStyle(isSelected, disabled)}
                  aria-selected={isSelected}
                  onClick={() => {
                    if (!disabled) handleSelectDate(viewYear, viewMonth, day);
                  }}
                  onMouseEnter={(e) => {
                    if (!disabled && !isSelected) {
                      (e.currentTarget as HTMLElement).style.backgroundColor =
                        "var(--st-secondary-background-color)";
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (!disabled && !isSelected) {
                      (e.currentTarget as HTMLElement).style.backgroundColor =
                        "transparent";
                    }
                  }}
                >
                  {day}
                </div>
              );
            })}
          </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default JpCalendarComponent;
