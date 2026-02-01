import { useState, useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight, X, Calendar } from "lucide-react";

interface DatePickerProps {
  value: string; // YYYY-MM-DD format or empty
  onChange: (value: string) => void;
  minDate?: Date;
  maxDate?: Date;
  label?: string;
  required?: boolean;
  placeholder?: string;
}

export default function DatePicker({
  value,
  onChange,
  minDate,
  maxDate,
  label,
  required = false,
  placeholder = "날짜를 선택하세요",
}: DatePickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [prevValue, setPrevValue] = useState(value);
  
  // 선택된 날짜 상태
  const [selectedDate, setSelectedDate] = useState<Date | null>(() => {
    if (value) {
      return new Date(value);
    }
    return null;
  });
  
  const [currentMonth, setCurrentMonth] = useState<Date>(() => {
    if (value) {
      return new Date(value);
    }
    return new Date();
  });

  // value가 외부에서 변경되었을 때만 업데이트 (getDerivedStateFromProps 패턴)
  if (value !== prevValue) {
    setPrevValue(value);
    if (value) {
      const date = new Date(value);
      setSelectedDate(date);
      setCurrentMonth(date);
    } else {
      setSelectedDate(null);
    }
  }

  // 외부 클릭 감지
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  // 달력 렌더링을 위한 날짜 배열 생성
  const getDaysInMonth = (date: Date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    const days: (Date | null)[] = [];

    // 이전 달의 빈 칸
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(null);
    }

    // 현재 달의 날짜들
    for (let i = 1; i <= daysInMonth; i++) {
      days.push(new Date(year, month, i));
    }

    return days;
  };

  const days = getDaysInMonth(currentMonth);
  const weekDays = ["일", "월", "화", "수", "목", "금", "토"];

  // 이전 달로 이동
  const goToPreviousMonth = () => {
    setCurrentMonth(
      new Date(currentMonth.getFullYear(), currentMonth.getMonth() - 1, 1)
    );
  };

  // 다음 달로 이동
  const goToNextMonth = () => {
    setCurrentMonth(
      new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 1)
    );
  };

  // 날짜 선택
  const handleDateSelect = (date: Date) => {
    setSelectedDate(date);
    
    // YYYY-MM-DD 형식으로 변환
    const year = date.getFullYear();
    const month = (date.getMonth() + 1).toString().padStart(2, "0");
    const day = date.getDate().toString().padStart(2, "0");
    const dateString = `${year}-${month}-${day}`;
    
    onChange(dateString);
    setIsOpen(false);
  };

  // 날짜가 선택 가능한지 확인
  const isDateSelectable = (date: Date | null) => {
    if (!date) return false;
    
    const checkDate = new Date(date);
    checkDate.setHours(0, 0, 0, 0);
    
    if (minDate) {
      const minCheck = new Date(minDate);
      minCheck.setHours(0, 0, 0, 0);
      if (checkDate < minCheck) return false;
    }
    
    if (maxDate) {
      const maxCheck = new Date(maxDate);
      maxCheck.setHours(0, 0, 0, 0);
      if (checkDate > maxCheck) return false;
    }
    
    return true;
  };

  // 날짜가 오늘인지 확인
  const isToday = (date: Date | null) => {
    if (!date) return false;
    const today = new Date();
    return (
      date.getDate() === today.getDate() &&
      date.getMonth() === today.getMonth() &&
      date.getFullYear() === today.getFullYear()
    );
  };

  // 날짜가 선택된 날짜인지 확인
  const isSelected = (date: Date | null) => {
    if (!date || !selectedDate) return false;
    return (
      date.getDate() === selectedDate.getDate() &&
      date.getMonth() === selectedDate.getMonth() &&
      date.getFullYear() === selectedDate.getFullYear()
    );
  };

  // 표시용 포맷
  const formatDisplayValue = () => {
    if (!value) return "";
    const date = new Date(value);
    const year = date.getFullYear();
    const month = (date.getMonth() + 1).toString().padStart(2, "0");
    const day = date.getDate().toString().padStart(2, "0");
    return `${year}년 ${month}월 ${day}일`;
  };

  return (
    <div ref={dropdownRef} className="relative">
      {label && (
        <label className="block text-sm font-medium text-gray-900 mb-2">
          {label} {required && <span className="text-[#F57F7A]">*</span>}
        </label>
      )}
      
      {/* Input Field */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#54738C] focus:border-transparent text-left flex items-center justify-between hover:border-[#54738C] transition-colors text-gray-700"
      >
        <span className={value ? "text-gray-900" : "text-gray-400"}>
          {value ? formatDisplayValue() : placeholder}
        </span>
        <Calendar className="w-5 h-5 text-gray-400" />
      </button>

      {/* Dropdown */}
      {isOpen && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-2xl border border-gray-200 z-50 overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-bold text-gray-900">날짜 선택</h3>
            <button
              onClick={() => setIsOpen(false)}
              className="w-8 h-8 flex items-center justify-center hover:bg-gray-100 rounded-full transition-colors"
            >
              <X className="w-5 h-5 text-gray-500" />
            </button>
          </div>

          {/* Content */}
          <div className="p-6">
            {/* Month Navigation */}
            <div className="flex items-center justify-between mb-4">
              <button
                onClick={goToPreviousMonth}
                className="w-10 h-10 flex items-center justify-center hover:bg-gray-100 rounded-full transition-colors"
              >
                <ChevronLeft className="w-5 h-5 text-gray-700" />
              </button>
              <h4 className="text-base font-bold text-gray-900">
                {currentMonth.getFullYear()}년 {currentMonth.getMonth() + 1}월
              </h4>
              <button
                onClick={goToNextMonth}
                className="w-10 h-10 flex items-center justify-center hover:bg-gray-100 rounded-full transition-colors"
              >
                <ChevronRight className="w-5 h-5 text-gray-700" />
              </button>
            </div>

            {/* Week Days */}
            <div className="grid grid-cols-7 gap-1 mb-1">
              {weekDays.map((day) => (
                <div
                  key={day}
                  className="text-center text-xs font-medium text-gray-500 py-1"
                >
                  {day}
                </div>
              ))}
            </div>

            {/* Calendar Days */}
            <div className="grid grid-cols-7 gap-1">
              {days.map((day, index) => {
                const selectable = isDateSelectable(day);
                const selected = isSelected(day);
                const today = isToday(day);

                return (
                  <button
                    key={index}
                    onClick={() => day && selectable && handleDateSelect(day)}
                    disabled={!day || !selectable}
                    className={`
                      aspect-square flex items-center justify-center rounded-lg text-sm font-medium transition-all
                      ${!day ? "invisible" : ""}
                      ${
                        selected
                          ? "bg-[#54738C] text-white font-bold shadow-md"
                          : today
                          ? "bg-[#F57F7A]/10 text-[#F57F7A] font-semibold"
                          : selectable
                          ? "hover:bg-gray-100 text-gray-900"
                          : "text-gray-300 cursor-not-allowed"
                      }
                    `}
                  >
                    {day?.getDate()}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
