import { useState, useEffect, useRef } from "react";
import { ChevronLeft, ChevronRight, X, Calendar, Clock } from "lucide-react";

import { Button } from "@/components/button";
import ScrollPicker from "@/components/ScrollPicker";

interface DateTimePickerProps {
  value: string; // ISO string or empty
  onChange: (value: string) => void;
  minDate?: Date;
  label?: string;
  required?: boolean;
}

export default function DateTimePicker({
  value,
  onChange,
  minDate = new Date(),
  label = "날짜 및 시간 선택",
  required = false,
}: DateTimePickerProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [viewMode, setViewMode] = useState<"date" | "time">("date");
  const dropdownRef = useRef<HTMLDivElement>(null);
  const [toastMessage, setToastMessage] = useState("");

  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => {
        setToastMessage("");
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [toastMessage]);

  // 선택된 날짜/시간 상태
  const [selectedDate, setSelectedDate] = useState<Date>(() => {
    if (value) {
      return new Date(value);
    }
    return new Date();
  });

  const [currentMonth, setCurrentMonth] = useState<Date>(() => {
    if (value) {
      return new Date(value);
    }
    return new Date();
  });

  // 시간 상태 (시작 시간을 현재 시간으로 초기화)
  const now = new Date();
  const currentHour = now.getHours();
  const currentMinute = now.getMinutes();

  // 12시간 형식으로 변환
  const getPeriodAndHour = (hour24: number): { period: "오전" | "오후"; hour: number } => {
    if (hour24 === 0) return { period: "오전", hour: 12 };
    if (hour24 < 12) return { period: "오전", hour: hour24 };
    if (hour24 === 12) return { period: "오후", hour: 12 };
    return { period: "오후", hour: hour24 - 12 };
  };

  const initialTime = getPeriodAndHour(currentHour);
  const [period, setPeriod] = useState<"오전" | "오후">(initialTime.period);
  const [hours, setHours] = useState(initialTime.hour);
  const [minutes, setMinutes] = useState(currentMinute);

  useEffect(() => {
    if (value) {
      const date = new Date(value);
      setSelectedDate(date);
      setCurrentMonth(date);

      const { period: p, hour: h } = getPeriodAndHour(date.getHours());
      setPeriod(p);
      setHours(h);
      setMinutes(date.getMinutes());
    }
  }, [value]);

  // 외부 클릭 감지
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
        setViewMode("date");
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
    setViewMode("time");
  };

  // 날짜가 선택 가능한지 확인 (minDate 이후만 선택 가능)
  const isDateSelectable = (date: Date | null) => {
    if (!date) return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const checkDate = new Date(date);
    checkDate.setHours(0, 0, 0, 0);
    const minDateCheck = new Date(minDate);
    minDateCheck.setHours(0, 0, 0, 0);
    return checkDate >= minDateCheck;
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

  // 완료 버튼 클릭
  const handleConfirm = () => {
    // 12시간 형식을 24시간 형식으로 변환
    let hour24 = hours;
    if (period === "오전") {
      if (hour24 === 12) hour24 = 0; // 오전 12시 = 00시
    } else {
      if (hour24 !== 12) hour24 += 12; // 오후 1시 = 13시, 오후 11시 = 23시 (오후 12시는 그대로 12시)
    }

    const finalDate = new Date(selectedDate);
    finalDate.setHours(hour24, minutes, 0, 0);

    // 과거 시간인지 확인
    const now = new Date();

    if (finalDate <= now) {
      setToastMessage("경매 종료 시간은 현재 시간 이후로 설정해야 합니다.");
      return;
    }

    // ISO string으로 변환하여 전달
    onChange(finalDate.toISOString());
    setIsOpen(false);
    setViewMode("date");
  };

  // 표시용 포맷
  const formatDisplayValue = () => {
    if (!value) return "";
    const date = new Date(value);
    const year = date.getFullYear();
    const month = (date.getMonth() + 1).toString().padStart(2, "0");
    const day = date.getDate().toString().padStart(2, "0");
    const hour = date.getHours().toString().padStart(2, "0");
    const minute = date.getMinutes().toString().padStart(2, "0");
    return `${year}년 ${month}월 ${day}일 ${hour}:${minute}`;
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
        className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#54738C] focus:border-transparent text-left flex items-center justify-between hover:border-[#54738C] transition-colors"
      >
        <span className={value ? "text-gray-900" : "text-gray-400"}>
          {value ? formatDisplayValue() : "날짜와 시간을 선택하세요"}
        </span>
        <Calendar className="w-5 h-5 text-gray-400" />
      </button>

      {/* Dropdown */}
      {isOpen && (
        <div className="absolute top-full left-0 right-0 mt-2 bg-white rounded-2xl shadow-2xl border border-gray-200 z-50 overflow-hidden">
          {/* Header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
            <h3 className="text-lg font-bold text-gray-900">
              {viewMode === "date" ? "날짜 선택" : "시간 선택"}
            </h3>
            <button
              onClick={() => {
                setIsOpen(false);
                setViewMode("date");
              }}
              className="w-8 h-8 flex items-center justify-center hover:bg-gray-100 rounded-full transition-colors"
            >
              <X className="w-5 h-5 text-gray-500" />
            </button>
          </div>

          {/* Content */}
          <div className="p-6">
            {viewMode === "date" ? (
              <>
                {/* Month Navigation */}
                <div className="flex items-center justify-between mb-6">
                  <button
                    onClick={goToPreviousMonth}
                    className="w-10 h-10 flex items-center justify-center hover:bg-gray-100 rounded-full transition-colors"
                  >
                    <ChevronLeft className="w-5 h-5 text-gray-700" />
                  </button>
                  <h4 className="text-lg font-bold text-gray-900">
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
                <div className="grid grid-cols-7 gap-2 mb-2">
                  {weekDays.map((day) => (
                    <div
                      key={day}
                      className="text-center text-sm font-medium text-gray-500 py-2"
                    >
                      {day}
                    </div>
                  ))}
                </div>

                {/* Calendar Days */}
                <div className="grid grid-cols-7 gap-2">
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
                          aspect-square flex items-center justify-center rounded-xl text-sm font-medium transition-all
                          ${!day ? "invisible" : ""}
                          ${selected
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
              </>
            ) : (
              <>
                {/* Time Picker */}
                <div className="space-y-4">
                  {/* Time Input */}
                  <div>
                    <div className="flex items-center gap-2 mb-3">
                      <Clock className="w-4 h-4 text-gray-600" />
                      <span className="text-sm font-medium text-gray-700">시간 설정</span>
                    </div>
                    <div className="flex items-center justify-center relative">
                      {/* Unified Selection Band Background */}
                      <div className="absolute left-0 right-0 h-[44px] bg-gray-100/80 rounded-xl -z-10 top-1/2 -translate-y-1/2 mx-2" />

                      <div className="flex items-center gap-1">
                        {/* Period Picker */}
                        <ScrollPicker
                          items={["오전", "오후"]}
                          value={period}
                          onChange={setPeriod}
                          className="w-16"
                        />

                        {/* Hours Picker */}
                        <ScrollPicker
                          items={[12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]}
                          value={hours}
                          onChange={setHours}
                          className="w-16"
                        />

                        <div className="text-xl font-bold text-gray-400 self-center px-1 mb-1">:</div>

                        {/* Minutes Picker */}
                        <ScrollPicker
                          items={Array.from({ length: 60 }, (_, i) => i)}
                          value={minutes}
                          onChange={setMinutes}
                          className="w-16"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Buttons */}
                  <div className="flex gap-3">
                    <Button
                      type="button"
                      onClick={() => setViewMode("date")}
                      variant="secondary"
                      className="flex-1 !rounded-2xl shadow-sm"
                    >
                      이전
                    </Button>
                    <Button
                      type="button"
                      onClick={handleConfirm}
                      variant="primary"
                      className="flex-1 !rounded-2xl shadow-md"
                    >
                      완료
                    </Button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      )}
      {/* Toast Notification */}
      {
        toastMessage && (
          <div className="fixed bottom-24 left-1/2 transform -translate-x-1/2 px-6 py-3 bg-gray-800/90 text-white rounded-full text-sm font-medium shadow-lg z-50 animate-fade-in-up transition-opacity duration-300">
            {toastMessage}
          </div>
        )
      }
    </div>
  );
}
