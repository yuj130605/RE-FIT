import React from "react";
import "./AiModeBar.css";

/**
 * AI 추천 모드 상단 바 Props
 */
type AiModeBarProps = {
    selectedClothesId: number | null;
    onCancel: () => void;
    onExecute: () => void;
    isLoadingSnaps?: boolean;
};

/**
 * AI 추천 모드 상단 바
 */
export const AiModeBar: React.FC<AiModeBarProps> = ({
    selectedClothesId,
    onCancel,
    onExecute,
    isLoadingSnaps = false,
}) => {
    const isExecuteDisabled = selectedClothesId === null || isLoadingSnaps;

    return (
        <div className="ai-mode-bar">
            <button
                className="ai-mode-bar__cancel-btn"
                onClick={onCancel}
                type="button"
            >
                취소
            </button>

            <div className="ai-mode-bar__title">
                AI 추천 모드
                {selectedClothesId && (
                    <span className="ai-mode-bar__badge">
                        의류 선택됨
                    </span>
                )}
            </div>

            <button
                className="ai-mode-bar__execute-btn"
                onClick={onExecute}
                disabled={isExecuteDisabled}
                type="button"
            >
                {isLoadingSnaps ? "로딩 중..." : "AI 추천 실행"}
            </button>
        </div>
    );
};
