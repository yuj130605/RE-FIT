import { useDragLayer } from 'react-dnd';
import { GripVertical, Filter, X } from 'lucide-react';

const layerStyles: React.CSSProperties = {
    position: 'fixed',
    pointerEvents: 'none', // 클릭 통과
    zIndex: 100,
    left: 0,
    top: 0,
    width: '100%',
    height: '100%',
};

function getItemStyles(initialOffset: { x: number; y: number } | null, currentOffset: { x: number; y: number } | null) {
    if (!initialOffset || !currentOffset) {
        return {
            display: 'none',
        };
    }

    const { x, y } = currentOffset;
    const transform = `translate(${x}px, ${y}px)`;

    return {
        transform,
        WebkitTransform: transform,
    };
}

export const CustomDragLayer = () => {
    const { isDragging, item, initialOffset, currentOffset } = useDragLayer((monitor) => ({
        item: monitor.getItem(),
        itemType: monitor.getItemType(),
        initialOffset: monitor.getInitialSourceClientOffset(),
        currentOffset: monitor.getSourceClientOffset(), // 드래그 중인 요소의 현재 위치 (offset from client)
        isDragging: monitor.isDragging(),
    }));

    if (!isDragging) {
        return null;
    }

    // item에는 { id, name, index } 등이 들어있다고 가정
    return (
        <div style={layerStyles}>
            <div style={getItemStyles(initialOffset, currentOffset)}>
                {/* Drag Preview Card */}
                <div className="bg-white rounded-xl shadow-2xl border border-gray-200 p-4 opacity-90 scale-[1.02] w-[350px]">
                    {/* Header Replica */}
                    <div className="flex items-center justify-between mb-3">
                        <div className="flex items-center gap-1">
                            <div className="cursor-grabbing">
                                <GripVertical size={18} className="text-gray-600" />
                            </div>
                            <h3 className="text-[15px] font-semibold text-[#11181c]">{item.name}</h3>
                        </div>
                        <div className="flex items-center gap-2">
                            <div className="text-gray-400">
                                <Filter size={18} />
                            </div>
                            <div className="text-gray-400">
                                <X size={18} />
                            </div>
                        </div>
                    </div>
                    {/* Visual Placeholder for content (Skeleton) */}
                    <div className="flex gap-3 overflow-hidden">
                        <div className="w-[120px] h-[120px] bg-gray-100 rounded-xl flex-shrink-0" />
                        <div className="w-[120px] h-[120px] bg-gray-100 rounded-xl flex-shrink-0" />
                        <div className="w-[80px] h-[120px] bg-gray-100 rounded-xl flex-shrink-0" />
                    </div>
                </div>
            </div>
        </div>
    );
};
