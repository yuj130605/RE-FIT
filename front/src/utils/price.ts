export const formatPrice = (price?: number) => {
    if (price === undefined || price === null) return "0";
    return price.toLocaleString("ko-KR");
};
