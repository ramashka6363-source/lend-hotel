export type RoomImage = {
  src: string;
  alt: string;
};

export type Room = {
  /** Стабильный ID физического домика для бронирований и будущих записей в Google Sheets. */
  id: string;
  slug: string;
  typeId: string;
  typeName: string;
  /** Порядковый номер домика внутри типа: №1–№4. */
  unitNumber: number;
  name: string;
  tagline: string;
  shortDescription: string;
  description: readonly string[];
  /** Цена за сутки в рублях (предоставлена заказчиком). */
  pricePerNight: number;
  capacity: number;
  areaSqm: number;
  bedrooms: number;
  beds: string;
  amenities: readonly string[];
  images: readonly RoomImage[];
  isDemo: true;
};

export type RoomType = {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  pricePerNight: number;
  unitCount: number;
  shortDescription: string;
  units: readonly Room[];
};

type RoomSeed = Omit<Room, "typeId" | "typeName" | "unitNumber"> & {
  units: number;
};

const stock = (file: string) => `/images/stock/${file}`;

const roomSeeds = [
  {
    id: "lake-house",
    slug: "lake-house",
    name: "Дом у озера",
    units: 4,
    tagline: "Уединение у воды",
    shortDescription:
      "Просторный дом на берегу лесного озера: просыпайтесь под шум воды и пение птиц.",
    description: [
      "Дом стоит у самой кромки воды, отражаясь в спокойной глади озера. На первом этаже — гостиная-столовая с панорамными окнами, на втором — спальни с видом на лес.",
      "Подходит для семейного отдыха или поездки с друзьями: места достаточно, чтобы каждый нашёл свой тихий уголок.",
    ],
    pricePerNight: 20000,
    capacity: 4,
    areaSqm: 52,
    bedrooms: 2,
    beds: "Двуспальная кровать и две односпальные",
    amenities: [
      "Две спальни",
      "Панорамные окна с видом на озеро",
      "Гостиная-столовая",
      "Душевая зона",
      "Терраса у воды",
      "Полотенца и постельное бельё",
    ],
    images: [
      { src: stock("cabin-by-lake.jpg"), alt: "Деревянный дом на берегу лесного озера" },
      {
        src: stock("cabin-dining-room.jpg"),
        alt: "Обеденная зона с панорамными окнами и видом на природу",
      },
      { src: stock("loft-bedroom.jpg"), alt: "Спальня на втором уровне с большим окном" },
      { src: stock("towels-on-bed.jpg"), alt: "Сложенные полотенца на кровати" },
    ],
    isDemo: true,
  },
  {
    id: "forest-edge",
    slug: "forest-edge",
    name: "Дом на опушке",
    units: 4,
    tagline: "Тишина на опушке леса",
    shortDescription:
      "Уютный дом на опушке леса — идеальное место для спокойных выходных и прогулок по тропам.",
    description: [
      "Дом расположен на опушке, откуда начинаются лесные тропы. Внутри — тёплые деревянные стены, просторная гостиная и две спальни.",
      "Здесь хорошо завтракать на террасе, слушать утренний лес и возвращаться к тёплому свету после долгих прогулок.",
    ],
    pricePerNight: 16000,
    capacity: 4,
    areaSqm: 48,
    bedrooms: 2,
    beds: "Двуспальная кровать и диван-кровать",
    amenities: [
      "Две спальни",
      "Терраса",
      "Обеденная зона",
      "Душевая зона",
      "Чайная станция",
      "Место для барбекю",
    ],
    images: [
      {
        src: stock("wooden-facade-and-pine.jpg"),
        alt: "Деревянный дом на опушке леса среди высоких сосен",
      },
      {
        src: stock("wood-panelled-interior.jpg"),
        alt: "Интерьер с деревянными панелями и открытыми полками",
      },
      {
        src: stock("wooden-terrace-dining.jpg"),
        alt: "Терраса с деревянным столом для завтрака на свежем воздухе",
      },
      { src: stock("forest-trail.jpg"), alt: "Лесная тропа, которая начинается у опушки" },
    ],
    isDemo: true,
  },
] as const satisfies readonly RoomSeed[];

export const roomTypes: readonly RoomType[] = roomSeeds.map((seed) => {
  const units: Room[] = Array.from({ length: seed.units }, (_, index) => {
    const unitNumber = index + 1;

    return {
      id: `room-${seed.slug}-${unitNumber}`,
      slug: `${seed.slug}-${unitNumber}`,
      typeId: seed.id,
      typeName: seed.name,
      unitNumber,
      name: `${seed.name} №${unitNumber}`,
      tagline: seed.tagline,
      shortDescription: seed.shortDescription,
      description: seed.description,
      pricePerNight: seed.pricePerNight,
      capacity: seed.capacity,
      areaSqm: seed.areaSqm,
      bedrooms: seed.bedrooms,
      beds: seed.beds,
      amenities: seed.amenities,
      images: seed.images,
      isDemo: seed.isDemo,
    };
  });

  return {
    id: seed.id,
    slug: seed.slug,
    name: seed.name,
    tagline: seed.tagline,
    pricePerNight: seed.pricePerNight,
    unitCount: seed.units,
    shortDescription: seed.shortDescription,
    units,
  };
});

export const rooms: readonly Room[] = roomTypes.flatMap((type) => type.units);

export function getRoomBySlug(slug: string): Room | undefined {
  return rooms.find((room) => room.slug === slug);
}

export function getRoomById(id: string): Room | undefined {
  return rooms.find((room) => room.id === id);
}

export function getRoomTypeById(id: string): RoomType | undefined {
  return roomTypes.find((type) => type.id === id);
}
