import { useState, useEffect, useRef } from "react";
import { useNavigate, useParams } from "react-router";
import { X, Camera, Loader2, Trash2, MessageCircle, Plus, ChevronLeft, ChevronRight } from "lucide-react";
import {
  getClothesDetailApi,
  updateClothesApi,
  deleteClothesApi,
  patchSalesInfoApi,
  toggleClothesVisibilityApi,
  addClothesImagesApi,
  deleteAddedImageApi,
  makeMainImageApi,
} from "@/api/clothes";
import { getCategoriesApi, getStylesApi } from "@/api/metadata";
import type { CategoryResponse, StyleOrBodyTypeResponse } from "@/types/metadata";
import type { ClothesDetailResponse } from "@/types/clothes";
import DatePicker from "@/components/DatePicker";
import { Button } from "@/components/button";

// Fallback category data (copied from AddClothes for UI when API categories unavailable)
const initialCategoryData = {
  "아우터": ["겨울 기타 코트", "겨울 더블 코트", "겨울 싱글 코트", "경량 패딩/패딩 베스트", "기타 아우터", "기타 점퍼/재킷", "나일론/코치 재킷", "레더/라이더스 재킷", "롱패딩/헤비 아우터", "무스탕/퍼", "베스트", "블루종/MA-1", "사파리/헌팅 재킷", "숏 패딩/숏 헤비 아우터", "숏패딩/헤비 아우터", "슈트/블레이저 재킷", "스타디움 재킷", "아노락 재킷", "카디건", "트러커 재킷", "트레이닝 재킷", "플리스", "플리스/뽀글이", "하프 패딩/하프 헤비 아우터", "환절기 코트", "후드 집업"],
  "상의": ["기타 상의", "긴소매 티셔츠", "나시/민소매 티셔츠", "니트/스웨터", "맨투맨/스웨트", "민소매 티셔츠", "반소매 티셔츠", "브라탑", "셔츠/블라우스", "유니폼", "피케/카라 티셔츠", "후드 티셔츠"],
  "바지": ["기타 바지", "데님 팬츠", "레깅스", "숏 팬츠", "숏팬츠", "슈트 팬츠/슬랙스", "오버롤", "일자 팬츠", "점프 슈트", "점프 슈트/오버올", "조거 팬츠", "코튼 팬츠", "트레이닝 팬츠", "트레이닝/조거 팬츠"],
  "원피스/스커트": ["롱스커트", "맥시원피스", "미니스커트", "미니원피스", "미디스커트", "미디원피스"],
  "가방": ["가방 소품", "골프가방", "기타가방", "라켓가방", "메신저/크로스 백", "백팩", "보스턴/더플백", "브리프 케이스", "숄더백", "에코백", "웨이스트 백", "지갑/머니클립", "캐리어", "클러치 백", "토트백", "파우치 백"],
  "신발": ["구두", "라이프스타일화", "부츠/워커", "샌들/슬리퍼", "스니커즈", "스포츠화", "신발용품", "패딩/퍼 신발"],
  "소품": ["머플러", "모자", "벨트", "선글라스/안경테", "시계", "액세서리", "양말/레그웨어", "주얼리"]
};

export default function EditClothes() {
  const navigate = useNavigate();
  const { id: clothesId } = useParams<{ id: string }>();
  const [product, setProduct] = useState<ClothesDetailResponse | null>(null);

  // Mirror AddClothes state shape so UI matches exactly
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
  const [initialIsPrivate, setInitialIsPrivate] = useState<boolean | null>(null);
  const [salePrice, setSalePrice] = useState("");
  const [description, setDescription] = useState("");
  const [newImages, setNewImages] = useState<File[]>([]);
  const [newPreviews, setNewPreviews] = useState<string[]>([]);
  const [demotedMainUrls, setDemotedMainUrls] = useState<string[]>([]); // 기존 대표 이미지가 강등된 URL들
  // 추가 이미지 프리뷰 상태: { type, index, url }
  const [previewingImage, setPreviewingImage] = useState<{ type: 'new' | 'existing' | 'demoted' | 'main'; index: number; url: string } | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  const [apiCategories, setApiCategories] = useState<CategoryResponse[]>([]);
  const [apiStyles, setApiStyles] = useState<StyleOrBodyTypeResponse[]>([]);

  // Touch handlers state
  const [touchStart, setTouchStart] = useState(0);
  const [touchEnd, setTouchEnd] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [toastMessage, setToastMessage] = useState("");

  useEffect(() => {
    if (toastMessage) {
      const timer = setTimeout(() => {
        setToastMessage("");
      }, 2000);
      return () => clearTimeout(timer);
    }
  }, [toastMessage]);


  useEffect(() => {
    fetchData();
  }, [clothesId]);

  const fetchData = async () => {
    try {
      // Load categories and styles like AddClothes
      const [categoriesRes, stylesRes] = await Promise.all([getCategoriesApi(), getStylesApi()]);
      setApiCategories(categoriesRes);
      setApiStyles(stylesRes);

      if (!clothesId) return;

      const data = await getClothesDetailApi(Number(clothesId));
      setProduct(data as ClothesDetailResponse);

      // image preview
      setImagePreview(data.thumbnail || (data.images && data.images[0]) || "");

      // Find category names from API response
      const majorNode = categoriesRes.find((c) => c.name === data.majorCategory);
      const subNode = majorNode?.children?.find((ch) => ch.name === data.subCategory);

      setMajorCategory(data.majorCategory || "");
      setSubCategory(data.subCategory || "");
      setName(data.productName || "");
      setPurchasePrice(data.purchasePrice ? String(data.purchasePrice.toLocaleString()) : (data.price ? String(data.price.toLocaleString()) : ""));
      setPurchaseDate(data.purchasedAt || "");
      // Map style names (returned by detail API) to style IDs from stylesRes
      const mappedStyleIds = (data.styles || []).map((s) => stylesRes.find(st => st.name === s)?.id).filter(Boolean) as number[];
      setStyleIds(mappedStyleIds || []);
      setSize(data.size || "");
      const privateValue = data.isPrivate === 1 || (data.isPrivate as any) === true;
      setIsPrivate(privateValue);
      setInitialIsPrivate(privateValue);
      setSalePrice(data.price ? String(data.price.toLocaleString()) : "");
      setDescription(data.description || "");
    } catch (error) {
      console.error(error);
      setProduct(null);
      setImagePreview("");
    } finally {
      setIsLoading(false);
    }
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImage(file);
    const reader = new FileReader();
    reader.onloadend = () => setImagePreview(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleNewImagesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    // Filter duplicates or limit count if needed
    setNewImages((prev) => [...prev, ...files]);

    // Generate previews
    files.forEach((file) => {
      const reader = new FileReader();
      reader.onloadend = () => {
        setNewPreviews((prev) => [...prev, reader.result as string]);
      };
      reader.readAsDataURL(file);
    });

    // Reset input value to allow selecting same file again if needed
    e.target.value = "";
  };

  const removeNewImage = (index: number) => {
    setNewImages((prev) => prev.filter((_, i) => i !== index));
    setNewPreviews((prev) => prev.filter((_, i) => i !== index));
  };

  const handleSetMain = (index: number) => {
    const fileToMain = newImages[index];
    if (!fileToMain) return;

    if (image instanceof File) {
      // Swapping two local files
      const oldMain = image;
      const oldMainPreview = imagePreview;

      // Update Main
      setImage(fileToMain);
      setImagePreview(newPreviews[index]);

      // Replace the one in list with old main
      const updatedFiles = [...newImages];
      updatedFiles[index] = oldMain;
      setNewImages(updatedFiles);

      const updatedPreviews = [...newPreviews];
      updatedPreviews[index] = oldMainPreview;
      setNewPreviews(updatedPreviews);
    } else {
      // Previous main was remote URL. Move new file to main.
      const oldMainPreview = imagePreview;

      // Update Main with new file
      setImage(fileToMain);
      setImagePreview(newPreviews[index]);

      // Remove selected image from newImages/newPreviews
      setNewImages(prev => prev.filter((_, i) => i !== index));
      setNewPreviews(prev => prev.filter((_, i) => i !== index));

      // Add old remote URL to demotedMainUrls so it shows in additional images
      if (oldMainPreview && !oldMainPreview.startsWith('data:')) {
        setDemotedMainUrls(prev => [...prev, oldMainPreview]);
      }
    }
  };

  const scrollLeft = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollBy({ left: -200, behavior: 'smooth' });
    }
  };

  const scrollRight = () => {
    if (scrollRef.current) {
      scrollRef.current.scrollBy({ left: 200, behavior: 'smooth' });
    }
  };

  const removeImage = () => {
    setImage(null);
    setImagePreview("");
  };


  const handleDeleteExistingImage = async (id: number) => {
    if (!clothesId) return;
    if (!confirm("정말 이 이미지를 삭제하시겠습니까?")) return;
    try {
      await deleteAddedImageApi(Number(clothesId), id);
      setToastMessage("이미지가 삭제되었습니다.");
      await fetchData();
    } catch (error) {
      console.error(error);
      setToastMessage("이미지 삭제 실패");
    }
  };

  const handleSetMainExisting = async (id: number) => {
    try {
      if (!clothesId) return;
      await makeMainImageApi(Number(clothesId), id);
      setToastMessage("대표 이미지가 변경되었습니다.");
      await fetchData();
    } catch (error) {
      console.error(error);
      setToastMessage("대표 이미지 설정 실패");
    }
  };

  const handleSubmit = async () => {
    if (!clothesId) return;
    if (!imagePreview) {
      setToastMessage("사진을 등록해주세요");
      return;
    }
    if (!majorCategory) {
      setToastMessage("카테고리를 선택해주세요");
      return;
    }

    // resolve category id
    const majorNode = apiCategories.find((c) => c.name === majorCategory);
    const subNode = majorNode?.children?.find((ch) => ch.name === subCategory);
    if (!majorNode || !subNode) {
      setToastMessage("선택한 카테고리 정보를 찾을 수 없습니다. 다시 시도해주세요.");
      return;
    }

    const categoryId = subNode.id || majorNode.id;

    setIsSubmitting(true);
    try {
      // Main clothes payload (PUT)
      const payload: any = {};
      if (categoryId) payload.categoryId = categoryId;
      if (name) payload.productName = name.trim();
      // backend expects `purchasePrice` (no past-tense 'purchased')
      if (purchasePrice) payload.purchasePrice = Number(purchasePrice.replace(/,/g, ''));
      if (purchaseDate) {
        const m = purchaseDate.match(/\d{4}-\d{2}-\d{2}/);
        payload.purchasedAt = m ? m[0] : purchaseDate;
      }
      if (size) payload.size = size;
      if (image instanceof File) payload.image = image;
      if (styleIds && styleIds.length > 0) payload.styleId = styleIds;

      await updateClothesApi(Number(clothesId), payload);

      // Sales info (price/description) is handled via a separate endpoint (PATCH)
      if (salePrice || description) {
        const salesPayload: any = {};
        if (salePrice) {
          const p = Number(salePrice.replace(/,/g, ''));
          if (Number.isFinite(p)) salesPayload.price = p;
        }
        if (description) salesPayload.description = description.trim();
        try {
          await patchSalesInfoApi(Number(clothesId), salesPayload);
        } catch (err: any) {
          console.error("PATCH /sales-info failed:", err.response?.data ?? err.message ?? err);
          throw err; // rethrow to be caught by outer catch
        }
      }

      if (initialIsPrivate !== null && isPrivate !== initialIsPrivate) {
        await toggleClothesVisibilityApi(Number(clothesId));
      }

      // Upload new additional images if any
      if (newImages.length > 0) {
        await addClothesImagesApi(Number(clothesId), newImages);
      }

      setToastMessage("상품이 수정되었습니다!");
      setTimeout(() => {
        navigate(`/product/${clothesId}`, { replace: true });
      }, 1000);
    } catch (error) {
      console.error(error);
      const errorMessage = (error as any).response?.data?.message || "상품 수정에 실패했습니다.";
      setToastMessage(errorMessage);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!clothesId) return;
    if (!confirm("정말 삭제하시겠습니까?")) {
      return;
    }

    setIsDeleting(true);

    try {
      await deleteClothesApi(Number(clothesId));
      setToastMessage("상품이 삭제되었습니다!");
      setTimeout(() => {
        navigate("/closet", { replace: true });
      }, 1000);
    } catch (error: any) {
      console.error("Failed to delete", error);
      const errorMessage = error.response?.data?.message || "삭제에 실패했습니다.";
      setToastMessage(errorMessage);
    } finally {
      setIsDeleting(false);
    }
  };

  // derive selected major category from API categories and current selection
  const selectedMajorCategory = apiCategories.find(c => c.name === majorCategory);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 max-w-md mx-auto flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-[#54738C] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-500">상품 정보를 불러오는 중...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 max-w-md mx-auto pb-20">
      {/* Header */}
      <div className="bg-white px-4 py-3 shadow-sm flex items-center justify-between">
        <button onClick={() => {
          if (window.history.state && window.history.state.idx > 0) navigate(-1);
          else navigate(`/product/${clothesId}`, { replace: true });
        }} className="p-1.5 hover:bg-gray-100 rounded-lg">
          <X className="w-5 h-5 text-gray-600" />
        </button>
        <h1 className="text-base font-semibold text-gray-900">상품 수정</h1>
        <div style={{ width: 40 }} />
      </div>

      <div className="px-4 py-4 space-y-4">
        {/* Image Upload */}
        <div>
          <label className="block text-xs font-medium text-gray-900 mb-1.5">
            사진 <span className="text-[#F57F7A]">*</span>
          </label>

          {/* 추가 이미지 프리뷰 모드 */}
          {/* 추가 이미지 프리뷰 모드 */}
          {/* 통합 이미지 뷰어 */}
          {(() => {
            // Flatten all images
            const allImages: Array<{ type: 'main' | 'new' | 'existing' | 'demoted'; index: number; url: string }> = [];
            if (imagePreview) allImages.push({ type: 'main', index: 0, url: imagePreview });
            newPreviews.forEach((url, idx) => allImages.push({ type: 'new', index: idx, url }));

            if (product?.images) {
              product.images.forEach((fullUrl, idx) => {
                const [realUrl] = fullUrl.split(":::");
                if (realUrl !== product.thumbnail) {
                  allImages.push({ type: 'existing', index: idx, url: realUrl });
                }
              });
            }

            demotedMainUrls.forEach((url, idx) => allImages.push({ type: 'demoted', index: idx, url }));

            // 현재 보여줄 이미지 결정
            const currentImg = previewingImage || (allImages.length > 0 ? allImages[0] : null);
            const currentIndex = currentImg ? allImages.findIndex(img => img.type === currentImg.type && img.index === currentImg.index) : -1;

            if (!currentImg && !imagePreview) {
              // 이미지가 하나도 없는 경우 (초기 상태)
              return (
                <label className="block cursor-pointer">
                  <input
                    type="file"
                    accept=".png, .jpg, .jpeg, .heic"
                    className="hidden"
                    onChange={handleImageChange}
                  />
                  <div className="relative aspect-square bg-gray-100 rounded-lg overflow-hidden border border-gray-200">
                    <div className="w-full h-full flex items-center justify-center">
                      <Camera className="w-10 h-10 text-gray-400" />
                    </div>
                  </div>
                </label>
              );
            }

            return (
              <div
                className="relative aspect-square bg-gray-100 rounded-lg overflow-hidden border border-gray-200 group/preview"
                onTouchStart={(e) => setTouchStart(e.targetTouches[0].clientX)}
                onTouchMove={(e) => setTouchEnd(e.targetTouches[0].clientX)}
                onTouchEnd={() => {
                  if (!touchStart || !touchEnd) return;
                  const distance = touchStart - touchEnd;
                  const isLeftSwipe = distance > 50;
                  const isRightSwipe = distance < -50;

                  if (isLeftSwipe && currentIndex < allImages.length - 1) {
                    setPreviewingImage(allImages[currentIndex + 1]);
                  }
                  if (isRightSwipe && currentIndex > 0) {
                    setPreviewingImage(allImages[currentIndex - 1]);
                  }

                  setTouchStart(0);
                  setTouchEnd(0);
                }}
              >
                <img src={currentImg?.url} alt="Preview" className="w-full h-full object-cover" />

                {/* 이미지 카운터 */}
                <div className="absolute top-4 right-4 bg-black/50 text-white px-3 py-1 rounded-full text-xs font-medium z-10">
                  {currentIndex + 1} / {allImages.length}
                </div>

                {/* Navigation Arrows - Web Only */}
                {allImages.length > 1 && (
                  <div className="hidden md:block">
                    {currentIndex > 0 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setPreviewingImage(allImages[currentIndex - 1]);
                        }}
                        className="absolute left-2 top-1/2 -translate-y-1/2 w-10 h-10 bg-white/80 hover:bg-white rounded-full flex items-center justify-center shadow-md opacity-0 group-hover/preview:opacity-100 transition-opacity"
                      >
                        <ChevronLeft className="w-6 h-6 text-gray-800" />
                      </button>
                    )}

                    {currentIndex < allImages.length - 1 && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setPreviewingImage(allImages[currentIndex + 1]);
                        }}
                        className="absolute right-2 top-1/2 -translate-y-1/2 w-10 h-10 bg-white/80 hover:bg-white rounded-full flex items-center justify-center shadow-md opacity-0 group-hover/preview:opacity-100 transition-opacity"
                      >
                        <ChevronRight className="w-6 h-6 text-gray-800" />
                      </button>
                    )}
                  </div>
                )}

                {/* 하단 컨트롤 영역 */}
                <div className="absolute bottom-0 left-0 right-0 p-4 flex justify-between items-end bg-gradient-to-t from-black/50 to-transparent">
                  <div className="flex gap-2">
                    {/* 대표 이미지가 아닐 때 대표 설정 버튼 표시 */}
                    {currentImg?.type !== 'main' && (
                      <button
                        type="button"
                        onClick={() => {
                          if (!currentImg) return;
                          if (currentImg.type === 'new') {
                            handleSetMain(currentImg.index);
                          } else if (currentImg.type === 'existing') {
                            const fullUrl = product?.images?.[currentImg.index];
                            if (fullUrl) {
                              const [, idParam] = fullUrl.split(':::');
                              const id = idParam ? Number(idParam) : currentImg.index;
                              handleSetMainExisting(id);
                            }
                          } else if (currentImg.type === 'demoted') {
                            setImagePreview(currentImg.url);
                            setImage(null);
                            setDemotedMainUrls(prev => prev.filter((_, i) => i !== currentImg.index));
                          }
                          setPreviewingImage(null); // 대표 설정 후 메인 뷰로 리셋
                        }}
                        className="text-white text-xs font-bold px-3 py-1.5 bg-[#54738C] rounded-full shadow-lg hover:bg-[#435c70]"
                      >
                        대표로 설정
                      </button>
                    )}

                    {/* 현재 보고 있는 이미지 삭제 버튼 */}
                    {currentImg?.type !== 'main' && (
                      <button
                        type="button"
                        onClick={() => {
                          if (!currentImg) return;
                          if (currentImg.type === 'new') {
                            removeNewImage(currentImg.index);
                          } else if (currentImg.type === 'existing') {
                            const fullUrl = product?.images?.[currentImg.index];
                            if (fullUrl) {
                              const [, idParam] = fullUrl.split(':::');
                              const id = idParam ? Number(idParam) : currentImg.index;
                              handleDeleteExistingImage(id);
                            }
                          } else if (currentImg.type === 'demoted') {
                            setDemotedMainUrls(prev => prev.filter((_, i) => i !== currentImg.index));
                          }

                          // 삭제 후 처리: 미리보기 상태 해제 또는 다음/이전 이미지로 이동
                          setPreviewingImage(null);
                        }}
                        className="text-white text-xs font-bold px-3 py-1.5 bg-red-500 rounded-full shadow-lg hover:bg-red-600"
                      >
                        삭제
                      </button>
                    )}
                  </div>

                  {/* 대표 이미지일 때만 사진 변경 버튼 표시 - 요청으로 제거됨 */}
                  {/* {currentImg?.type === 'main' && (
                    <label className="cursor-pointer bg-white/20 backdrop-blur-md p-2 rounded-full hover:bg-white/30 transition-colors">
                      <input
                        type="file"
                        accept=".png, .jpg, .jpeg, .heic"
                        className="hidden"
                        onChange={handleImageChange}
                      />
                      <Camera className="w-6 h-6 text-white" />
                    </label>
                  )} */}
                </div>
              </div>
            );
          })()}
          <div className="relative group">
            <button
              type="button"
              onClick={scrollLeft}
              className="absolute left-0 top-1/2 -translate-y-1/2 -translate-x-3 z-10 bg-white/80 rounded-full p-1 shadow-md hover:bg-white transition-colors"
            >
              <ChevronLeft className="w-5 h-5 text-gray-600" />
            </button>
            <button
              type="button"
              onClick={scrollRight}
              className="absolute right-0 top-1/2 -translate-y-1/2 translate-x-3 z-10 bg-white/80 rounded-full p-1 shadow-md hover:bg-white transition-colors rotate-180"
            >
              <ChevronLeft className="w-5 h-5 text-gray-600" />
            </button>

            <div
              ref={scrollRef}
              className="flex gap-3 overflow-x-auto pb-2 scrollbar-hide snap-x"
              onTouchStart={(e) => e.stopPropagation()}
            >
              <label className="flex-shrink-0 w-24 h-24 bg-gray-50 border border-gray-200 rounded-lg flex flex-col items-center justify-center cursor-pointer hover:bg-gray-100 transition-colors snap-start">
                <input
                  type="file"
                  multiple
                  accept=".png, .jpg, .jpeg, .heic"
                  className="hidden"
                  onChange={handleNewImagesChange}
                />
                <Plus className="w-6 h-6 text-gray-400 mb-1" />
                <span className="text-xs text-gray-400">추가</span>
              </label>

              {/* 대표 이미지 (맨 앞에 표시) */}
              {imagePreview && (
                <div
                  className={`flex-shrink-0 w-24 h-24 relative rounded-lg overflow-hidden snap-start cursor-pointer ${previewingImage?.type === 'main'
                    ? 'border-2 border-[#54738C] ring-2 ring-[#54738C]/30'
                    : 'border-2 border-[#F57F7A]'
                    }`}
                  onClick={() => setPreviewingImage({ type: 'main' as any, index: 0, url: imagePreview })}
                >
                  <img src={imagePreview} alt="" className="w-full h-full object-cover" />
                  <div className="absolute top-1 left-1 bg-[#F57F7A] text-white text-[9px] px-1.5 py-0.5 rounded font-bold">
                    대표
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      // 대표 이미지 삭제 시 다른 이미지를 대표로 변경
                      if (newPreviews.length > 0) {
                        // 새로 추가한 이미지 중 첫 번째를 대표로
                        setImage(newImages[0]);
                        setImagePreview(newPreviews[0]);
                        setNewImages(prev => prev.slice(1));
                        setNewPreviews(prev => prev.slice(1));
                        setToastMessage("다음 이미지가 대표로 설정되었습니다.");
                      } else if (product?.images && product.images.length > 0) {
                        // 기존 추가 이미지 중 첫 번째를 대표로 (URL)
                        const [firstUrl] = product.images[0].split(":::");
                        setImage(null);
                        setImagePreview(firstUrl);
                        // product.images에서 첫 번째 제거 (로컬 상태만)
                        setProduct(prev => prev ? { ...prev, images: prev.images?.slice(1) || null } : null);
                        setToastMessage("다음 이미지가 대표로 설정되었습니다.");
                      } else if (demotedMainUrls.length > 0) {
                        // 강등된 이미지 중 첫 번째를 대표로
                        setImage(null);
                        setImagePreview(demotedMainUrls[0]);
                        setDemotedMainUrls(prev => prev.slice(1));
                        setToastMessage("다음 이미지가 대표로 설정되었습니다.");
                      } else {
                        // 다른 이미지가 없으면 그냥 삭제
                        setImage(null);
                        setImagePreview("");
                        setToastMessage("대표 이미지가 삭제되었습니다.");
                      }
                      setPreviewingImage(null);
                    }}
                    className="absolute top-1 right-1 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center text-xs font-bold shadow-sm"
                  >
                    ×
                  </button>
                </div>
              )}

              {newPreviews.map((preview, idx) => (
                <div
                  key={`new-${idx}`}
                  className={`flex-shrink-0 w-24 h-24 relative rounded-lg overflow-hidden snap-start cursor-pointer ${previewingImage?.type === 'new' && previewingImage?.index === idx
                    ? 'border-2 border-[#54738C] ring-2 ring-[#54738C]/30'
                    : 'border border-gray-200'
                    }`}
                  onClick={() => setPreviewingImage({ type: 'new', index: idx, url: preview })}
                >
                  <img src={preview} alt="" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      removeNewImage(idx);
                      if (previewingImage?.type === 'new' && previewingImage?.index === idx) {
                        setPreviewingImage(null);
                      }
                    }}
                    className="absolute top-1 right-1 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center text-xs font-bold shadow-sm"
                  >
                    ×
                  </button>
                </div>
              ))}


              {product?.images && product.images.length > 0 && product.images.map((fullUrl, idx) => {
                const [realUrl, idParam] = fullUrl.split(":::");
                const id = idParam ? Number(idParam) : idx;

                if (realUrl === product.thumbnail) return null;

                return (
                  <div
                    key={`exist-${idx}`}
                    className={`flex-shrink-0 w-24 h-24 relative rounded-lg overflow-hidden snap-start cursor-pointer ${previewingImage?.type === 'existing' && previewingImage?.index === idx
                      ? 'border-2 border-[#54738C] ring-2 ring-[#54738C]/30'
                      : 'border border-gray-200'
                      }`}
                    onClick={() => setPreviewingImage({ type: 'existing', index: idx, url: realUrl })}
                  >
                    <img src={realUrl} alt="" className="w-full h-full object-cover" />
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteExistingImage(id);
                        if (previewingImage?.type === 'existing' && previewingImage?.index === idx) {
                          setPreviewingImage(null);
                        }
                      }}
                      className="absolute top-1 right-1 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center text-xs font-bold shadow-sm"
                    >
                      ×
                    </button>
                  </div>
                );
              })}

              {/* 강등된 기존 대표 이미지 (원격 URL) */}
              {demotedMainUrls.map((url, idx) => (
                <div
                  key={`demoted-${idx}`}
                  className={`flex-shrink-0 w-24 h-24 relative rounded-lg overflow-hidden snap-start cursor-pointer ${previewingImage?.type === 'demoted' && previewingImage?.index === idx
                    ? 'border-2 border-[#54738C] ring-2 ring-[#54738C]/30'
                    : 'border border-gray-200'
                    }`}
                  onClick={() => setPreviewingImage({ type: 'demoted', index: idx, url })}
                >
                  <img src={url} alt="" className="w-full h-full object-cover" />
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setDemotedMainUrls(prev => prev.filter((_, i) => i !== idx));
                      if (previewingImage?.type === 'demoted' && previewingImage?.index === idx) {
                        setPreviewingImage(null);
                      }
                    }}
                    className="absolute top-1 right-1 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center text-xs font-bold shadow-sm"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Major Category */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <label className="text-base font-medium text-gray-900">
              카테고리 <span className="text-[#F57F7A]">*</span>
            </label>
          </div>
          <div className="flex flex-wrap gap-2">
            {apiCategories.length > 0 ? apiCategories.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => { setMajorCategory(c.name); setSubCategory(""); }}
                className={`px-5 py-2.5 rounded-full text-sm font-medium transition-all ${majorCategory === c.name
                  ? "bg-[#54738C] text-white shadow-md"
                  : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                  }`}
              >
                {c.name}
              </button>
            )) : Object.keys(initialCategoryData).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => { setMajorCategory(cat); setSubCategory(""); }}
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
              <label className="text-base font-medium text-gray-900">세부 카테고리 <span className="text-[#F57F7A]">*</span></label>
            </div>
            <div className="flex flex-wrap gap-2">
              {(apiCategories.find(c => c.name === majorCategory)?.children?.map((s) => s.name) || initialCategoryData[majorCategory as keyof typeof initialCategoryData]).map((sub) => (
                <button
                  key={sub}
                  type="button"
                  onClick={() => setSubCategory(sub)}
                  className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${subCategory === sub
                    ? "bg-[#54738C] text-white shadow-md"
                    : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                    }`}
                >
                  {sub}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="border-t border-gray-100"></div>

        {/* Name */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <label className="text-base font-medium text-gray-900">상품명</label>
            <span className="text-sm text-gray-400">선택</span>
          </div>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={100}
            placeholder="예: 오버핏 후드 집업"
            className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#54738C] focus:border-transparent"
          />
        </div>

        {/* Purchase Price */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <label className="text-base font-medium text-gray-900">구매 가격</label>
            <span className="text-sm text-gray-400">선택</span>
          </div>
          <div className="relative">
            <input
              type="text"
              value={purchasePrice}
              onChange={(e) => {
                const num = e.target.value.replace(/[^0-9]/g, '');
                if (num === '') {
                  setPurchasePrice('');
                } else {
                  let parsedValue = parseInt(num);
                  if (parsedValue > 2100000000) parsedValue = 2100000000;
                  setPurchasePrice(parsedValue.toLocaleString());
                }
              }}
              placeholder="89,000"
              className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#54738C] focus:border-transparent"
            />
            <span className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-500">원</span>
          </div>
        </div>

        {/* Purchase Date */}
        <div>
          <DatePicker label="구매 일시" value={purchaseDate} onChange={setPurchaseDate} maxDate={new Date()} placeholder="날짜를 선택하세요" />
        </div>

        {/* Style */}
        {apiStyles.length > 0 && (
          <div>
            <div className="flex items-center justify-between mb-3">
              <label className="text-base font-medium text-gray-900">스타일</label>
              <span className="text-sm text-gray-400">선택 (복수 가능)</span>
            </div>
            <div className="flex flex-wrap gap-2">
              {apiStyles.map((style) => (
                <button
                  key={style.id}
                  type="button"
                  onClick={() => setStyleIds(prev => prev.includes(style.id) ? prev.filter(id => id !== style.id) : [...prev, style.id])}
                  className={`px-4 py-2 rounded-full text-sm font-medium transition-all ${styleIds.includes(style.id) ? 'bg-[#54738C] text-white shadow-md' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'}`}
                >
                  {style.name}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Size */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <label className="text-base font-medium text-gray-900">사이즈</label>
            <span className="text-sm text-gray-400">선택</span>
          </div>
          <input type="text" value={size} onChange={(e) => setSize(e.target.value)} maxLength={30} placeholder="예: M, 95, 270mm 등" className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#54738C] focus:border-transparent" />
        </div>

        {/* Privacy Toggle */}
        <div>
          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-xl">
            <div>
              <label className="text-base font-medium text-gray-900 block mb-1">비공개로 등록</label>
              <p className="text-xs text-gray-500">옷장에만 저장되고 다른 사용자에게 보이지 않습니다</p>
            </div>
            <button type="button" onClick={() => setIsPrivate(!isPrivate)} className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${isPrivate ? 'bg-[#54738C]' : 'bg-gray-300'}`}>
              <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${isPrivate ? 'translate-x-6' : 'translate-x-1'}`} />
            </button>
          </div>
        </div>

        <div className="border-t border-gray-100"></div>

        {/* Sale Price */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <label className="text-base font-medium text-gray-900">판매 희망 가격</label>
            <span className="text-sm text-gray-400">선택</span>
          </div>
          <div className="relative">
            <input type="text" value={salePrice} onChange={(e) => {
              const num = e.target.value.replace(/[^0-9]/g, '');
              if (num === '') {
                setSalePrice('');
              } else {
                let parsedValue = parseInt(num);
                if (parsedValue > 2100000000) parsedValue = 2100000000;
                setSalePrice(parsedValue.toLocaleString());
              }
            }} placeholder="65,000" className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#54738C] focus:border-transparent" />
            <span className="absolute right-4 top-1/2 transform -translate-y-1/2 text-gray-500">원</span>
          </div>
        </div>

        {/* Description */}
        <div>
          <div className="flex items-center justify-between mb-3">
            <label className="text-base font-medium text-gray-900">판매 설명</label>
            <span className="text-sm text-gray-400">선택</span>
          </div>
          <textarea value={description} onChange={(e) => setDescription(e.target.value)} maxLength={1000} placeholder="상품 상태, 사이즈 정보, 거래 방법 등을 자유롭게 작성해주세요." rows={4} className="w-full px-4 py-3 border border-gray-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#54738C] focus:border-transparent resize-none" />
        </div>

        {/* Delete Button removed per request */}
      </div>

      {/* Bottom save bar */}
      <div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 px-4 py-4 max-w-md mx-auto z-40">
        <div className="max-w-md mx-auto">
          <Button size="full" variant={isSubmitting || !imagePreview || !majorCategory ? "outline" : "primary"} onClick={handleSubmit} disabled={isSubmitting || !imagePreview || !majorCategory}>
            {isSubmitting ? "저장 중..." : "저장"}
          </Button>
        </div>
      </div>

      {/* Floating Chat Button */}
      <button
        onClick={() => navigate("/chat")}
        className="fixed bottom-20 right-6 w-14 h-14 bg-[#54738C] rounded-full shadow-lg flex items-center justify-center hover:bg-[#435c70] transition-colors z-50"
      >
        <MessageCircle className="w-6 h-6 text-white" />
      </button>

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
