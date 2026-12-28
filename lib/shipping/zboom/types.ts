export interface ZBoomChoice {
  id: number;
  title: string;
  subTitle?: string;
}

export interface ZBoomReceiver {
  fullName: string;
  mobile: string;
  address: string;
  no: string;
  unit: string;
  postalCode: string;
  latitude: number;
  longitude: number;
  provinceId: number;
  cityId: number;
}

export interface ZBoomParcelCreateInput {
  isFragile: boolean;
  allowReceiverToFillDetails: boolean;
  externalId: string;
  requiredBarcodeCount: number;
  value: number;
  warehouseId: number;
  categoryId: number;
  boxSizeId: number;
  receiver: ZBoomReceiver;
}

export interface ZBoomCreatedParcel {
  id: number;
  externalId: string;
  barcode: string;
}

export interface ZBoomCreateResult {
  orderId: number;
  orderCode: string;
  warehouseId: number;
  parcels: ZBoomCreatedParcel[];
  isSuccess: boolean;
}

export interface ZBoomStoredShipment {
  status: "creating" | "created" | "failed" | "unknown";
  attemptId: string;
  requestedAt: Date;
  updatedAt: Date;
  orderId?: number;
  orderCode?: string;
  warehouseId?: number;
  parcels?: ZBoomCreatedParcel[];
  errorMessage?: string;
}
