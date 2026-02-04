import React from 'react';
import './AiRecommendModeBar.css';

interface AiRecommendModeBarProps {
    selectedClothesId: number | null;
    onCancel: () => void;
    onExecute: () => void;
}

/**
 * AI 추천 모드 상단 바
 * - 취소 버튼: AI 모드 종료
 * - 실행 버튼: 의류 선택 시 활성화, 클릭 시 AI 추천 실행
 */
export function AiRecommendModeBar({
    selectedClothesId,
    onCancel,
    onExecute,
}: AiRecommendModeBarProps) {
    const isExecuteDisabled = !selectedClothesId;

    return (
        <div className="ai-recommend-mode-bar">
            <button className="mode-bar-cancel-btn" onClick={onCancel}>
                취소
            </button>
            <div className="mode-bar-title">AI 추천 모드</div>
            <button
                className="mode-bar-execute-btn"
                onClick={onExecute}
                disabled={isExecuteDisabled}
            >
                AI 추천 실행
            </button>
        </div>
    );
}
