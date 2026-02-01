import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router";
import { ChevronLeft, Plus, X } from "lucide-react";
import { getCategoriesApi } from "@/api/metadata";
import { useDispatch } from "react-redux";
import { addPendingItem } from "@/features/registering/registeringSlice";
import type { ClothesRegistRequest } from "@/types/clothes";
import type { CategoryResponse } from "@/types/metadata";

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
  const dispatch = useDispatch();

  const [image, setImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string>("");
  const [majorCategory, setMajorCategory] = useState("");
  const [subCategory, setSubCategory] = useState("");
  const [name, setName] = useState("");
  const [purchasePrice, setPurchasePrice] = useState("");
  const [purchaseDate, setPurchaseDate] = useState("");

  const [apiCategories, setApiCategories] = useState<CategoryResponse[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    // Load categories for ID resolution
    getCategoriesApi().then(setApiCategories).catch(console.error);
  }, []);

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setImage(file);

    const reader = new FileReader();
    reader.onloadend = () => {
      setImagePreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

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
    setPurchasePrice(parseInt(numValue).toLocaleString());
  };

  const handleMajorCategorySelect = (category: string) => {
    setMajorCategory(category);
    setSubCategory(""); // Reset sub category
  };

  const handleComplete = async () => {
    if (isSubmitting) return;

    // Validation
    if (!image) {
      alert("사진을 등록해주세요.");
      return;
    }
    if (!majorCategory) {
      alert("카테고리를 선택해주세요.");
      return;
    }
    if (!subCategory) {
      alert("세부 카테고리를 선택해주세요.");
      return;
    }

    // Resolve Category ID
    const majorNode = apiCategories.find(c => c.name === majorCategory);
    if (!majorNode) {
      console.error("Major category not found in API response", majorCategory);
      alert("카테고리 정보를 불러오는데 문제가 있습니다. 잠시 후 다시 시도해주세요.");
      return;
    }

    // Check children for subCategory
    const subNode = majorNode.children?.find(c => c.name === subCategory);

    if (!subNode) {
      alert("선택한 세부 카테고리에 해당하는 ID를 찾을 수 없습니다. 다시 시도해주세요.");
      return;
    }
    const targetCategoryId = subNode.id;

    setIsSubmitting(true);
    try {
      const req: ClothesRegistRequest = {
        categoryId: targetCategoryId,
        productName: name.trim() || undefined,
        purchasedPrice: purchasePrice ? Number(purchasePrice.replace(/,/g, '')) : undefined,
        purchasedAt: purchaseDate || undefined,
        image: image!,
      };

      dispatch(addPendingItem(req));

      alert("등록 대기 목록에 추가되었습니다.");
      navigate("/registering-items-list");
    } catch (error) {
      console.error("Failed to add pending item", error);
      alert("등록에 실패했습니다.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const canComplete = image && majorCategory && subCategory && !isSubmitting;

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
          {imagePreview ? (
            <div className="w-full aspect-square bg-gray-50 relative">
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
            <label className="block w-full aspect-square bg-gray-50 cursor-pointer hover:bg-gray-100 transition-colors">
              <div className="w-full h-full flex flex-col items-center justify-center text-gray-400">
                <Plus className="w-12 h-12 mb-2" />
                <p className="text-sm">사진을 추가해주세요</p>
                <p className="text-xs mt-1">1장</p>
              </div>
              <input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="hidden"
              />
            </label>
          )}
        </div>

        {/* Form Section */}
        <div className="px-4 py-6 space-y-6">
          {/* Major Category */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <label className="text-base font-medium text-gray-900">
                카테고리 <span className="text-[#F57F7A]">*</span>
              </label>
            </div>
            <div className="flex flex-wrap gap-2">
              {Object.keys(initialCategoryData).map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => handleMajorCategorySelect(cat)}
                  className={`px-5 py-2.5 rounded-full text-sm font-medium transition-all ${majorCategory === cat
                    ? "bg-[#54738C] text-white shadow-md"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                    }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Sub Category */}
          {majorCategory && (
            <div>
              <div className="flex items-center justify-between mb-3">
                <label className="text-base font-medium text-gray-900">
                  세부 카테고리 <span className="text-[#F57F7A]">*</span>
                </label>
              </div>
              <div className="flex flex-wrap gap-2">
                {initialCategoryData[majorCategory as keyof typeof initialCategoryData].map((subCat) => (
                  <button
                    key={subCat}
                    type="button"
                    onClick={() => setSubCategory(subCat)}
                    className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${subCategory === subCat
                      ? "bg-[#54738C] text-white shadow-md"
                      : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                      }`}
                  >
                    {subCat}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="border-t border-gray-100"></div>

          {/* Name */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <label className="text-base font-medium text-gray-900">
                상품명
              </label>
              <span className="text-sm text-gray-400">선택</span>
            </div>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="예: 오버핏 후드 집업"
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#54738C] focus:border-transparent"
            />
          </div>

          {/* Purchase Price */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <label className="text-base font-medium text-gray-900">
                구매 가격
              </label>
              <span className="text-sm text-gray-400">선택</span>
            </div>
            <div className="relative">
              <span className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-500">₩</span>
              <input
                type="text"
                value={purchasePrice}
                onChange={(e) => handlePriceChange(e.target.value)}
                placeholder="89,000"
                className="w-full pl-10 pr-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#54738C] focus:border-transparent"
              />
            </div>
          </div>

          {/* Purchase Date */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <label className="text-base font-medium text-gray-900">
                구매 일시
              </label>
              <span className="text-sm text-gray-400">선택</span>
            </div>
            <input
              type="date"
              value={purchaseDate}
              onChange={(e) => setPurchaseDate(e.target.value)}
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#54738C] focus:border-transparent"
            />
          </div>

        </div>
      </div>

      {/* Bottom Button */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-100 px-4 py-4 max-w-md mx-auto">
        <button
          onClick={handleComplete}
          disabled={!canComplete}
          className={`w-full py-4 rounded-xl font-semibold transition-colors ${canComplete
            ? "bg-[#54738C] text-white hover:bg-[#435C70]"
            : "bg-gray-100 text-gray-400 cursor-not-allowed"
            }`}
        >
          {isSubmitting ? "등록 중..." : "완료"}
        </button>
      </div>
    </div>
  );
}
