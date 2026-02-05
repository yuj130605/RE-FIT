import { useState, useEffect, useRef } from "react";
import { useNavigate, useParams } from "react-router";
import { X, Camera, Loader2, Trash2, MessageCircle, Plus, ChevronLeft, ChevronRight, Star } from "lucide-react";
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

      {/* Main Image Viewer Area */}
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
          // 이미지가 하나도 없는 경우 - 초기 업로드 UI
          return (
            <div className="w-full bg-gray-100 flex items-center justify-center aspect-square border-b border-gray-200">
              <label className="flex flex-col items-center justify-center cursor-pointer p-10 w-full h-full">
                <input
                  type="file"
                  accept=".png, .jpg, .jpeg, .heic"
                  className="hidden"
                  onChange={handleImageChange}
                />
                <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center shadow-sm mb-3">
                  <Camera className="w-8 h-8 text-[#54738C]" />
                </div>
                <span className="text-sm font-medium text-gray-500">사진 등록하기</span>
              </label>
            </div>
          );
        }

        return (
          <div className="bg-white pb-6 border-b border-gray-100">
            {/* Main Image Viewer */}
            <div
              className="relative w-full overflow-hidden bg-gray-100 group/preview"
              style={{ paddingBottom: '100%' }}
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
              <div className="absolute inset-0">
                <img src={currentImg?.url} alt="Preview" className="w-full h-full object-cover" />

                {/* 상단 컨트롤 영역 (삭제) */}
                <div className="absolute top-4 right-4 z-20">
                  {/* 현재 보고 있는 이미지 삭제 버튼 */}
                  {currentImg?.type !== 'main' && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (!currentImg) return;

                        // 삭제 후 보여줄 이미지 계산
                        let nextImageToPreview: typeof currentImg | null = null;

                        if (currentIndex === allImages.length - 1) {
                          // 마지막 이미지인 경우 이전 이미지 보여주기
                          if (currentIndex > 0) {
                            nextImageToPreview = allImages[currentIndex - 1];
                          }
                        } else {
                          // 다음 이미지가 있는 경우
                          const nextImg = allImages[currentIndex + 1];
                          if (nextImg.type === currentImg.type) {
                            // 같은 타입이면 인덱스가 당겨지므로 현재 인덱스(값) 유지
                            // (삭제된 자리로 다음 이미지가 들어옴)
                            nextImageToPreview = currentImg;
                          } else {
                            // 다른 타입이면 다음 이미지 정보 사용
                            nextImageToPreview = nextImg;
                          }
                        }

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

                        setPreviewingImage(nextImageToPreview);
                      }}
                      className="p-3 bg-black/40 hover:bg-black/60 backdrop-blur-md rounded-full text-white transition-all shadow-sm"
                      title="삭제"
                    >
                      <Trash2 className="w-6 h-6" />
                    </button>
                  )}
                </div>

                {/* 이미지 카운터 */}
                <div className="absolute top-4 left-4 bg-black/40 text-white px-3 py-1 rounded-full text-xs font-medium z-10 backdrop-blur-md">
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
                        className="absolute left-2 top-1/2 -translate-y-1/2 w-10 h-10 bg-white/80 hover:bg-white rounded-full flex items-center justify-center shadow-md opacity-0 group-hover/preview:opacity-100 transition-opacity z-20"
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
                        className="absolute right-2 top-1/2 -translate-y-1/2 w-10 h-10 bg-white/80 hover:bg-white rounded-full flex items-center justify-center shadow-md opacity-0 group-hover/preview:opacity-100 transition-opacity z-20"
                      >
                        <ChevronRight className="w-6 h-6 text-gray-800" />
                      </button>
                    )}
                  </div>
                )}

                {/* 하단 컨트롤 영역 (대표 설정) */}
                <div className="absolute bottom-4 right-4 z-20">
                  {/* 대표 이미지가 아닐 때 대표 설정 버튼 */}
                  {currentImg?.type !== 'main' && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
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
                        setPreviewingImage(null);
                      }}
                      className="px-6 py-2.5 bg-[#54738C] hover:bg-[#435c70] backdrop-blur-md rounded-full text-white text-base font-bold shadow-lg transition-transform active:scale-95 flex items-center gap-2"
                    >
                      대표로 설정
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Thumbnail Strip */}
            <div className="px-4 mt-4 relative group">
              <button
                type="button"
                onClick={scrollLeft}
                className="hidden md:flex absolute left-0 top-1/2 -translate-y-1/2 z-10 bg-white/90 rounded-full p-1.5 shadow-lg hover:bg-white transition-opacity opacity-0 group-hover:opacity-100 border border-gray-100"
              >
                <ChevronLeft className="w-5 h-5 text-gray-700" />
              </button>
              <button
                type="button"
                onClick={scrollRight}
                className="hidden md:flex absolute right-0 top-1/2 -translate-y-1/2 z-10 bg-white/90 rounded-full p-1.5 shadow-lg hover:bg-white transition-opacity opacity-0 group-hover:opacity-100 border border-gray-100"
              >
                <ChevronRight className="w-5 h-5 text-gray-700" />
              </button>
              <div className="flex gap-2 overflow-x-auto pb-2 scrollbar-hide snap-x" ref={scrollRef}>
                {/* 사진 추가 버튼 */}
                <label className="flex-shrink-0 w-16 h-16 bg-gray-50 border border-gray-200 rounded-lg flex flex-col items-center justify-center cursor-pointer hover:bg-gray-100 transition-colors snap-start">
                  <input
                    type="file"
                    multiple
                    accept=".png, .jpg, .jpeg, .heic"
                    className="hidden"
                    onChange={handleNewImagesChange}
                  />
                  <Plus className="w-5 h-5 text-gray-400" />
                </label>

                {/* 전체 이미지 썸네일 */}
                {allImages.map((img, idx) => (
                  <div
                    key={`${img.type}-${img.index}`}
                    onClick={() => setPreviewingImage(img)}
                    className={`relative flex-shrink-0 w-16 h-16 rounded-lg overflow-hidden cursor-pointer snap-start transition-all ${img.type === currentImg?.type && img.index === currentImg?.index
                      ? 'border-2 border-[#54738C] ring-2 ring-[#54738C]/20 opacity-100'
                      : 'border border-gray-200 opacity-70 hover:opacity-100'
                      }`}
                  >
                    <img src={img.url} alt="" className="w-full h-full object-cover" />
                    {img.type === 'main' && (
                      <div className="absolute top-0 left-0 bg-[#54738C] text-white text-[9px] px-1 py-0.5 font-bold rounded-br">
                        대표
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        );
      })()}

      <div className="px-5 py-6 space-y-8 bg-white">

        {/* Major Category */}
        <section>
          <div className="flex items-center justify-between mb-4">
            <label className="text-sm font-bold text-gray-800">
              카테고리 <span className="text-red-500">*</span>
            </label>
          </div>
          <div className="flex flex-wrap gap-2.5">
            {apiCategories.length > 0 ? apiCategories.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => { setMajorCategory(c.name); setSubCategory(""); }}
                className={`px-4 py-2.5 rounded-2xl text-sm font-medium transition-all duration-200 border ${majorCategory === c.name
                  ? "bg-[#54738C] text-white border-[#54738C] shadow-md transform scale-[1.02]"
                  : "bg-white text-gray-600 border-gray-200 hover:bg-gray-50 hover:border-gray-300"
                  }`}
              >
                {c.name}
              </button>
            )) : Object.keys(initialCategoryData).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => { setMajorCategory(cat); setSubCategory(""); }}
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
              <label className="text-sm font-bold text-gray-800">상세 카테고리 <span className="text-red-500">*</span></label>
            </div>
            <div className="flex flex-wrap gap-2">
              {(apiCategories.find(c => c.name === majorCategory)?.children?.map((s) => s.name) || initialCategoryData[majorCategory as keyof typeof initialCategoryData]).map((sub) => (
                <button
                  key={sub}
                  type="button"
                  onClick={() => setSubCategory(sub)}
                  className={`px-3.5 py-2.5 rounded-2xl text-sm font-medium transition-all duration-200 border ${subCategory === sub
                    ? "bg-[#54738C] text-white border-[#54738C] shadow-sm ring-1 ring-[#54738C]"
                    : "bg-white text-gray-500 border-gray-100 hover:bg-gray-50 hover:border-gray-200"
                    }`}
                >
                  {sub}
                </button>
              ))}
            </div>
          </section>
        )
        }

        <div className="h-px bg-gray-100 my-2" />

        {/* Name */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <label className="text-sm font-bold text-gray-800">상품명</label>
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
            <label className="text-sm font-bold text-gray-800">구매 가격</label>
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
              placeholder="0"
              className="w-full px-5 py-4 bg-gray-50 border-0 rounded-2xl text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#54738C]/20 focus:bg-white transition-all duration-200 font-medium text-lg text-right pr-10"
            />
            <span className="absolute right-5 top-1/2 transform -translate-y-1/2 text-gray-500 font-medium">원</span>
          </div>
        </section>

        {/* Purchase Date */}
        <section>
          <DatePicker label="구매 일시" value={purchaseDate} onChange={setPurchaseDate} maxDate={new Date()} placeholder="날짜 선택" />
        </section>

        <div className="h-px bg-gray-100 my-2" />

        {/* Style */}
        {apiStyles.length > 0 && (
          <section>
            <div className="flex items-center justify-between mb-4">
              <label className="text-sm font-bold text-gray-800">스타일 <span className="text-xs font-normal text-gray-400 ml-1">(다중 선택 가능)</span></label>
            </div>
            <div className="flex flex-wrap gap-2">
              {apiStyles.map((style) => (
                <button
                  key={style.id}
                  type="button"
                  onClick={() => setStyleIds(prev => prev.includes(style.id) ? prev.filter(id => id !== style.id) : [...prev, style.id])}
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
        )
        }

        {/* Size */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <label className="text-sm font-bold text-gray-800">사이즈</label>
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
              <label className="text-sm font-bold text-gray-900 block mb-1">비공개로 등록</label>
              <p className="text-xs text-gray-500">나만의 옷장에만 보관합니다</p>
            </div>
            <div className={`relative inline-flex h-7 w-12 items-center rounded-full transition-colors duration-200 bg-gray-200 ${isPrivate ? '!bg-gray-800' : ''}`}>
              <span className={`inline-block h-5 w-5 transform rounded-full bg-white transition-transform duration-200 shadow-sm ml-1 ${isPrivate ? 'translate-x-5' : ''}`} />
            </div>
          </div>
        </section>

        <div className="h-px bg-gray-100 my-2" />

        {/* Sale Price */}
        <section>
          <div className="flex items-center justify-between mb-3">
            <label className="text-sm font-bold text-gray-800">판매 희망 가격</label>
          </div>
          <div className="relative">
            <input
              type="text"
              value={salePrice}
              onChange={(e) => {
                const num = e.target.value.replace(/[^0-9]/g, '');
                if (num === '') {
                  setSalePrice('');
                } else {
                  let parsedValue = parseInt(num);
                  if (parsedValue > 2100000000) parsedValue = 2100000000;
                  setSalePrice(parsedValue.toLocaleString());
                }
              }}
              placeholder="0"
              className={`w-full px-5 py-4 bg-gray-50 border-0 rounded-2xl text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#54738C]/20 focus:bg-white transition-all duration-200 font-medium text-lg text-right pr-10 ${salePrice ? 'text-[#54738C] font-bold' : ''}`}
            />
            <span className="absolute right-5 top-1/2 transform -translate-y-1/2 text-gray-500 font-medium">원</span>
          </div>
        </section>

        {/* Description */}
        <section className="pb-24">
          <div className="flex items-center justify-between mb-3">
            <label className="text-sm font-bold text-gray-800">설명</label>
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

      </div >

      {/* Bottom save bar */}
      < div className="fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 px-4 py-4 max-w-md mx-auto z-40" >
        <div className="max-w-md mx-auto">
          <Button size="full" variant={isSubmitting || !imagePreview || !majorCategory ? "outline" : "primary"} onClick={handleSubmit} disabled={isSubmitting || !imagePreview || !majorCategory}>
            {isSubmitting ? "저장 중..." : "저장"}
          </Button>
        </div>
      </div >

      {/* Toast Notification */}
      {
        toastMessage && (
          <div className="fixed bottom-24 left-1/2 transform -translate-x-1/2 px-6 py-3 bg-gray-800/90 text-white rounded-full text-sm font-medium shadow-lg z-50 animate-fade-in-up transition-opacity duration-300">
            {toastMessage}
          </div>
        )
      }
    </div >
  );
}
