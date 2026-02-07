import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router";
import { ChevronLeft, Plus, X } from "lucide-react";
import { getCategoriesApi, getStylesApi } from "@/api/metadata";
import { registClothesApi } from "@/api/clothes";
import type { CategoryResponse, StyleOrBodyTypeResponse } from "@/types/metadata";
import DatePicker from "@/components/DatePicker";
import useImagePicker from "@/hooks/useImagePicker";
import ImageActionSheet from "@/components/common/ImageActionSheet";
import { Button } from "@/components/button";

// Fallback data for UI rendering (will be used if API fails or for initial render)
const initialCategoryData = {
  "아우터": ["겨울 기타 코트", "겨울 더블 코트", "겨울 싱글 코트", "경량 패딩/패딩 베스트", "기타 아우터", "기타 점퍼/재킷", "나일론/코치 재킷", "레더/라이더스 재킷", "롱패딩/헤비 아우터", "무스탕/퍼", "베스트", "블루종/MA-1", "사파리/헌팅 재킷", "숏 패딩/숏 헤비 아우터", "숏패딩/헤비 아우터", "슈트/블레이저 재킷", "스타디움 재킷", "아노락 재킷", "카디건", "트러커 재킷", "트레이닝 재킷", "플리스", "플리스/뽀글이", "하프 패딩/하프 헤비 아우터", "환절기 코트", "후드 집업"],
  "상의": ["기타 상의", "긴소매 티셔츠", "나시/민소매 티셔츠", "니트/스웨터", "맨투맨/스웨트", "민소매 티셔츠", "반소매 티셔츠", "브라탑", "셔츠/블라우스", "유니폼", "피케/카라 티셔츠", "후드 티셔츠"],
  "바지": ["기타 바지", "데님 팬츠", "레깅스", "숏 팬츠", "숏팬츠", "슈트 팬츠/슬랙스", "오버롤", "일자 팬츠", "점프 슈트", "점프 슈트/오버올", "조거 팬츠", "코튼 팬츠", "트레이닝 팬츠", "트레이닝/조거 팬츠"],
  "원피스/스커트": ["롱스커트", "맥시원피스", "미니스커트", "미니원피스", "미디스커트", "미디원피스"],
  "가방": ["가방 소품", "골프가방", "기타가방", "라켓가방", "메신저/크로스 백", "백팩", "보스턴/더플백", "브리프 케이스", "숄더백", "에코백", "웨이스트 백", "지갑/머니클립", "캐리어", "클러치 백", "토트백", "파우치 백"],
  "신발": ["구두", "라이프스타일화", "부츠/워커", "샌들/슬리퍼", "스니커즈", "스포츠화", "신발용품", "패딩/퍼 신발"],
  "소품": ["머플러", "모자", "벨트", "선글라스/안경테", "시계", "액세서리", "양말/레그웨어", "주얼리"]
};

export default function AddClothes() {
  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state as { fromRegisteringList?: boolean };
  const fromRegisteringList = state?.fromRegisteringList || false;

  const [image, setImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>("");
  const [majorCategory, setMajorCategory] = useState("");
  const [subCategory, setSubCategory] = useState("");
  const [name, setName] = useState("");
  const [purchasePrice, setPurchasePrice] = useState("");
  const [purchaseDate, setPurchaseDate] = useState("");
  const [styleIds, setStyleIds] = useState<number[]>([]);
  const [size, setSize] = useState("");
  const [isPrivate, setIsPrivate] = useState(false);

  // 판매 정보
  const [salePrice, setSalePrice] = useState("");
  const [description, setDescription] = useState("");

  const [apiCategories, setApiCategories] = useState<CategoryResponse[]>([]);
  const [apiStyles, setApiStyles] = useState<StyleOrBodyTypeResponse[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isActionSheetOpen, setIsActionSheetOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState("");

  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => {
        setToastMessage("");
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [toastMessage]);

  const { renderInputs, selectCamera, selectGallery, isLoading: isImageLoading } = useImagePicker({
    onImageSelected: (file, previewUrl) => {
      setImage(file);
      setImagePreview(previewUrl);
    },
    onError: (error) => {
      setToastMessage("이미지를 불러오는데 실패했습니다.");
      console.error(error);
    }
  });

  useEffect(() => {
    // Load categories and styles for ID resolution
    Promise.all([
      getCategoriesApi(),
      getStylesApi()
    ]).then(([categories, styles]) => {
      setApiCategories(categories);
      setApiStyles(styles);
    }).catch(console.error);
  }, []);

  const removeImage = () => {
    setImage(null);
    setImagePreview("");
  };

  const handlePriceChange = (value: string) => {
    const numValue = value.replace(/[^0-9]/g, '');
    if (numValue === '') {
      setPurchasePrice('');
      return;
    }
    let parsedValue = parseInt(numValue);
    if (parsedValue > 2100000000) {
      parsedValue = 2100000000;
    }
    setPurchasePrice(parsedValue.toLocaleString());
  };

  const handleMajorCategorySelect = (category: string) => {
    setMajorCategory(category);
    setSubCategory(""); // Reset sub category
  };

  const handleStyleToggle = (styleId: number) => {
    setStyleIds((prev) =>
      prev.includes(styleId)
        ? prev.filter((id) => id !== styleId)
        : [...prev, styleId]
    );
  };

  const handleSalePriceChange = (value: string) => {
    const numValue = value.replace(/[^0-9]/g, '');
    if (numValue === '') {
      setSalePrice('');
      return;
    }
    let parsedValue = parseInt(numValue);
    if (parsedValue > 2100000000) {
      parsedValue = 2100000000;
    }
    setSalePrice(parsedValue.toLocaleString());
  };

  const handleComplete = async () => {
    if (isSubmitting) return;

    // Validation
    if (!image) {
      setToastMessage("사진을 등록해주세요.");
      return;
    }
    if (!majorCategory) {
      setToastMessage("카테고리를 선택해주세요.");
      return;
    }
    if (!subCategory) {
      setToastMessage("세부 카테고리를 선택해주세요.");
      return;
    }

    // Resolve Category ID
    const majorNode = apiCategories.find(c => c.name === majorCategory);
    if (!majorNode) {
      console.error("Major category not found in API response", majorCategory);
      setToastMessage("카테고리 정보를 불러오는데 문제가 있습니다. 잠시 후 다시 시도해주세요.");
      return;
    }

    // Check children for subCategory
    const subNode = majorNode.children?.find(c => c.name === subCategory);

    if (!subNode) {
      setToastMessage("선택한 세부 카테고리에 해당하는 ID를 찾을 수 없습니다. 다시 시도해주세요.");
      return;
    }
    const targetCategoryId = subNode.id;

    setIsSubmitting(true);
    try {
      // 1. 옷 등록 (판매 정보 포함)
      await registClothesApi({
        request: [{
          categoryId: targetCategoryId,
          productName: name.trim() || undefined,
          purchasedPrice: purchasePrice ? Number(purchasePrice.replace(/,/g, '')) : undefined,
          purchasedAt: purchaseDate || undefined,
          styleId: styleIds.length > 0 ? styleIds : undefined,
          size: size || undefined,
          price: salePrice ? Number(salePrice.replace(/,/g, '')) : undefined,
          description: description.trim() || undefined,
          isPrivate: isPrivate,
          image: image!,
        }]
      });

      setToastMessage("옷장에 등록되었습니다.");
      navigate("/closet");
    } catch (error) {
      console.error("Failed to register clothes", error);
      setToastMessage("등록에 실패했습니다.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const canComplete = image && majorCategory && subCategory && !isSubmitting && !isImageLoading;

  return (
    <div className="min-h-screen bg-white max-w-md mx-auto">
      {/* Header */}
      <div className="fixed top-0 left-0 right-0 bg-white z-50 max-w-md mx-auto border-b border-gray-100">
        <div className="flex items-center justify-between px-4 h-[56px]">
          <button
            onClick={() => navigate(fromRegisteringList ? "/registering-items-list" : "/closet")}
            className="w-10 h-10 flex items-center justify-center hover:bg-gray-50 rounded-full transition-colors"
          >
            <ChevronLeft className="w-6 h-6" />
          </button>
          <h1 className="text-lg font-semibold">옷 등록하기</h1>
          <div className="w-10" />
        </div>
      </div>

      {/* Content */}
      <div className="pt-[56px] pb-24">
        {/* Image Upload */}
        <div className="relative">
          {isImageLoading ? (
            <div className="w-full aspect-square bg-gray-50 flex items-center justify-center">
              <div className="flex flex-col items-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#54738C] mb-2"></div>
                <p className="text-sm text-gray-500">이미지 처리 중...</p>
              </div>
            </div>
          ) : imagePreview ? (
            <div className="border border-gray-200 w-full aspect-square bg-gray-50 relative">
              <img
                src={imagePreview}
                alt="업로드된 이미지"
                className="w-full h-full object-cover"
              />
              <button
                onClick={removeImage}
                className="absolute top-4 right-4 w-8 h-8 bg-black/70 rounded-full flex items-center justify-center hover:bg-black transition-colors"
              >
                <X className="w-5 h-5 text-white" />
              </button>
            </div>
          ) : (
            <button
              onClick={() => setIsActionSheetOpen(true)}
              className="block w-full aspect-square bg-gray-50 cursor-pointer hover:bg-gray-100 transition-colors"
            >
              <div className="w-full h-full flex flex-col items-center justify-center text-gray-400">
                <Plus className="w-12 h-12 mb-2" />
                <p className="text-sm">사진을 추가해주세요</p>
                <p className="text-xs mt-1">1장</p>
              </div>
            </button>
          )}
        </div>

        <div className="px-5 py-6 space-y-8 bg-white">
          {/* Major Category */}
          <section>
            <div className="flex items-center justify-between mb-4">
              <label className="text-sm font-bold text-gray-800">
                카테고리 <span className="text-red-500">*</span>
              </label>
            </div>
            <div className="flex flex-wrap gap-2.5">
              {Object.keys(initialCategoryData).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => handleMajorCategorySelect(cat)}
                  className={`px-4 py-2.5 rounded-2xl text-sm font-medium transition-all duration-200 border ${majorCategory === cat
                    ? "bg-[#54738C] text-white border-[#54738C] shadow-md transform scale-[1.02]"
                    : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50 hover:border-gray-300"
                    }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </section>

          {/* Sub Category */}
          {majorCategory && (
            <section className="animate-fade-in-down">
              <div className="flex items-center justify-between mb-4">
                <label className="text-sm font-bold text-gray-800">
                  상세 카테고리 <span className="text-red-500">*</span>
                </label>
              </div>
              <div className="flex flex-wrap gap-2">
                {initialCategoryData[majorCategory as keyof typeof initialCategoryData].map((subCat) => (
                  <button
                    key={subCat}
                    type="button"
                    onClick={() => setSubCategory(subCat)}
                    className={`px-3.5 py-2.5 rounded-2xl text-sm font-medium transition-all duration-200 border ${subCategory === subCat
                      ? "bg-[#54738C] text-white border-[#54738C] shadow-sm ring-1 ring-[#54738C]"
                      : "bg-white text-gray-500 border-gray-100 hover:bg-gray-50 hover:border-gray-200"
                      }`}
                  >
                    {subCat}
                  </button>
                ))}
              </div>
            </section>
          )}

          <div className="h-px bg-gray-100 my-2" />

          {/* Name */}
          <section>
            <div className="flex items-center justify-between mb-3">
              <label className="text-sm font-bold text-gray-800">
                상품명
              </label>
            </div>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={100}
              placeholder="상품명을 입력해주세요"
              className="w-full px-5 py-4 bg-gray-50 border-0 rounded-2xl text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#54738C]/20 focus:bg-white transition-all duration-200"
            />
          </section>

          {/* Purchase Price */}
          <section>
            <div className="flex items-center justify-between mb-3">
              <label className="text-sm font-bold text-gray-800">
                구매 가격
              </label>
            </div>
            <div className="relative">
              <input
                type="text"
                value={purchasePrice}
                onChange={(e) => handlePriceChange(e.target.value)}
                placeholder="0"
                inputMode="numeric"
                pattern="[0-9]*"
                className="w-full px-5 py-4 bg-gray-50 border-0 rounded-2xl text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#54738C]/20 focus:bg-white transition-all duration-200 font-medium text-lg text-right pr-10"
              />
              <span className="absolute right-5 top-1/2 transform -translate-y-1/2 text-gray-500 font-medium">원</span>
            </div>
          </section>

          {/* Purchase Date */}
          <section>
            <DatePicker
              label="구매 일시"
              value={purchaseDate}
              onChange={setPurchaseDate}
              maxDate={new Date()}
              placeholder="날짜 선택"
            />
          </section>

          <div className="h-px bg-gray-100 my-2" />

          {/* Style */}
          {apiStyles.length > 0 && (
            <section>
              <div className="flex items-center justify-between mb-4">
                <label className="text-sm font-bold text-gray-800">
                  스타일 <span className="text-xs font-normal text-gray-400 ml-1">(다중 선택 가능)</span>
                </label>
              </div>
              <div className="flex flex-wrap gap-2">
                {apiStyles.map((style) => (
                  <button
                    key={style.id}
                    type="button"
                    onClick={() => handleStyleToggle(style.id)}
                    className={`px-4 py-2 rounded-full text-sm font-medium transition-all duration-200 border ${styleIds.includes(style.id)
                      ? "bg-white text-[#54738C] border-[#54738C] shadow-sm ring-1 ring-[#54738C]"
                      : "bg-white text-gray-500 border-gray-200 hover:border-gray-300"
                      }`}
                  >
                    #{style.name}
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Size */}
          <section>
            <div className="flex items-center justify-between mb-3">
              <label className="text-sm font-bold text-gray-800">
                사이즈
              </label>
            </div>
            <input
              type="text"
              value={size}
              onChange={(e) => setSize(e.target.value)}
              maxLength={30}
              placeholder="예: M, 95, 270mm"
              className="w-full px-5 py-4 bg-gray-50 border-0 rounded-2xl text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#54738C]/20 focus:bg-white transition-all duration-200"
            />
          </section>

          {/* Privacy Toggle */}
          <section>
            <div className="flex items-center justify-between p-5 bg-gray-50/50 rounded-2xl border border-gray-100 active:bg-gray-100 transition-colors cursor-pointer" onClick={() => setIsPrivate(!isPrivate)}>
              <div>
                <label className="text-sm font-bold text-gray-900 block mb-1">
                  비공개로 등록
                </label>
                <p className="text-xs text-gray-500">나만의 옷장에만 보관합니다</p>
              </div>
              <div className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors duration-200 bg-gray-200 ${isPrivate ? '!bg-gray-800' : ''}`}>
                <span className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform duration-200 shadow-sm ml-1 ${isPrivate ? 'translate-x-5' : ''}`} />
              </div>
            </div>
          </section>

          <div className="h-px bg-gray-100 my-2" />

          {/* Sale Price - Optional */}
          <section>
            <div className="flex items-center justify-between mb-3">
              <label className="text-sm font-bold text-gray-800">
                판매 희망 가격
              </label>
            </div>
            <div className="relative">
              <input
                type="text"
                value={salePrice}
                onChange={(e) => handleSalePriceChange(e.target.value)}
                placeholder="0"
                inputMode="numeric"
                pattern="[0-9]*"
                className={`w-full px-5 py-4 bg-gray-50 border-0 rounded-2xl text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#54738C]/20 focus:bg-white transition-all duration-200 font-medium text-lg text-right pr-10 ${salePrice ? 'text-[#54738C] font-bold' : ''}`}
              />
              <span className="absolute right-5 top-1/2 transform -translate-y-1/2 text-gray-500 font-medium">원</span>
            </div>
          </section>

          {/* Description - Optional */}
          <section className="pb-24">
            <div className="flex items-center justify-between mb-3">
              <label className="text-sm font-bold text-gray-800">
                판매 설명
              </label>
            </div>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              maxLength={1000}
              placeholder="판매에 필요한 정보를 작성해주세요."
              rows={4}
              className="w-full px-5 py-4 bg-gray-50 border-0 rounded-2xl text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#54738C]/20 focus:bg-white transition-all duration-200 resize-none leading-relaxed"
            />
          </section>

        </div>
      </div>

      {/* Bottom Button */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 px-4 py-4 max-w-md mx-auto">
        <Button
          size="full"
          variant={canComplete ? "primary" : "outline"}
          onClick={handleComplete}
          disabled={!canComplete}
        >
          {isSubmitting ? "등록 중..." : "완료"}
        </Button>
      </div>
      <ImageActionSheet
        open={isActionSheetOpen}
        onClose={() => setIsActionSheetOpen(false)}
        onSelectCamera={selectCamera}
        onSelectGallery={selectGallery}
      />

      {/* Hidden Inputs */}
      {renderInputs()}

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

