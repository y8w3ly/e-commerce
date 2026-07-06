ALGERIA_WILAYAS = [
    {"code": "01", "name_fr": "Adrar", "name_ar": "أدرار"},
    {"code": "02", "name_fr": "Chlef", "name_ar": "الشلف"},
    {"code": "03", "name_fr": "Laghouat", "name_ar": "الأغواط"},
    {"code": "04", "name_fr": "Oum El Bouaghi", "name_ar": "أم البواقي"},
    {"code": "05", "name_fr": "Batna", "name_ar": "باتنة"},
    {"code": "06", "name_fr": "Bejaia", "name_ar": "بجاية"},
    {"code": "07", "name_fr": "Biskra", "name_ar": "بسكرة"},
    {"code": "08", "name_fr": "Bechar", "name_ar": "بشار"},
    {"code": "09", "name_fr": "Blida", "name_ar": "البليدة"},
    {"code": "10", "name_fr": "Bouira", "name_ar": "البويرة"},
    {"code": "11", "name_fr": "Tamanrasset", "name_ar": "تمنراست"},
    {"code": "12", "name_fr": "Tebessa", "name_ar": "تبسة"},
    {"code": "13", "name_fr": "Tlemcen", "name_ar": "تلمسان"},
    {"code": "14", "name_fr": "Tiaret", "name_ar": "تيارت"},
    {"code": "15", "name_fr": "Tizi Ouzou", "name_ar": "تيزي وزو"},
    {"code": "16", "name_fr": "Alger", "name_ar": "الجزائر"},
    {"code": "17", "name_fr": "Djelfa", "name_ar": "الجلفة"},
    {"code": "18", "name_fr": "Jijel", "name_ar": "جيجل"},
    {"code": "19", "name_fr": "Setif", "name_ar": "سطيف"},
    {"code": "20", "name_fr": "Saida", "name_ar": "سعيدة"},
    {"code": "21", "name_fr": "Skikda", "name_ar": "سكيكدة"},
    {"code": "22", "name_fr": "Sidi Bel Abbes", "name_ar": "سيدي بلعباس"},
    {"code": "23", "name_fr": "Annaba", "name_ar": "عنابة"},
    {"code": "24", "name_fr": "Guelma", "name_ar": "قالمة"},
    {"code": "25", "name_fr": "Constantine", "name_ar": "قسنطينة"},
    {"code": "26", "name_fr": "Medea", "name_ar": "المدية"},
    {"code": "27", "name_fr": "Mostaganem", "name_ar": "مستغانم"},
    {"code": "28", "name_fr": "M'Sila", "name_ar": "المسيلة"},
    {"code": "29", "name_fr": "Mascara", "name_ar": "معسكر"},
    {"code": "30", "name_fr": "Ouargla", "name_ar": "ورقلة"},
    {"code": "31", "name_fr": "Oran", "name_ar": "وهران"},
    {"code": "32", "name_fr": "El Bayadh", "name_ar": "البيض"},
    {"code": "33", "name_fr": "Illizi", "name_ar": "إليزي"},
    {"code": "34", "name_fr": "Bordj Bou Arreridj", "name_ar": "برج بوعريريج"},
    {"code": "35", "name_fr": "Boumerdes", "name_ar": "بومرداس"},
    {"code": "36", "name_fr": "El Tarf", "name_ar": "الطارف"},
    {"code": "37", "name_fr": "Tindouf", "name_ar": "تندوف"},
    {"code": "38", "name_fr": "Tissemsilt", "name_ar": "تيسمسيلت"},
    {"code": "39", "name_fr": "El Oued", "name_ar": "الوادي"},
    {"code": "40", "name_fr": "Khenchela", "name_ar": "خنشلة"},
    {"code": "41", "name_fr": "Souk Ahras", "name_ar": "سوق أهراس"},
    {"code": "42", "name_fr": "Tipaza", "name_ar": "تيبازة"},
    {"code": "43", "name_fr": "Mila", "name_ar": "ميلة"},
    {"code": "44", "name_fr": "Ain Defla", "name_ar": "عين الدفلى"},
    {"code": "45", "name_fr": "Naama", "name_ar": "النعامة"},
    {"code": "46", "name_fr": "Ain Temouchent", "name_ar": "عين تموشنت"},
    {"code": "47", "name_fr": "Ghardaia", "name_ar": "غرداية"},
    {"code": "48", "name_fr": "Relizane", "name_ar": "غليزان"},
    {"code": "49", "name_fr": "Timimoun", "name_ar": "تيميمون"},
    {"code": "50", "name_fr": "Bordj Badji Mokhtar", "name_ar": "برج باجي مختار"},
    {"code": "51", "name_fr": "Ouled Djellal", "name_ar": "أولاد جلال"},
    {"code": "52", "name_fr": "Beni Abbes", "name_ar": "بني عباس"},
    {"code": "53", "name_fr": "In Salah", "name_ar": "عين صالح"},
    {"code": "54", "name_fr": "In Guezzam", "name_ar": "عين قزام"},
    {"code": "55", "name_fr": "Touggourt", "name_ar": "تقرت"},
    {"code": "56", "name_fr": "Djanet", "name_ar": "جانت"},
    {"code": "57", "name_fr": "El M'Ghair", "name_ar": "المغير"},
    {"code": "58", "name_fr": "El Meniaa", "name_ar": "المنيعة"},
]

DEFAULT_DELIVERY_SERVICES = [
    {
        "slug": "livraison-boutique",
        "name_fr": "Livraison boutique",
        "name_ar": "",
        "supported_types": ["ain_temouchent"],
        "active": True,
    },
    {
        "slug": "zr-express",
        "name_fr": "ZR Express",
        "name_ar": "",
        "supported_types": ["home_delivery", "stop_desk"],
        "active": True,
    },
]

AIN_TEMOUCHENT_STARTER_COMMUNES = [
    {
        "commune_code": "livraison-boutique-ain-temouchent",
        "name_fr": "Ain Temouchent",
        "name_ar": "عين تموشنت",
        "price": 150,
    },
    {
        "commune_code": "livraison-boutique-beni-saf",
        "name_fr": "Beni Saf",
        "name_ar": "بني صاف",
        "price": 350,
    },
    {
        "commune_code": "livraison-boutique-el-amria",
        "name_fr": "El Amria",
        "name_ar": "العامرية",
        "price": 200,
    },
    {
        "commune_code": "livraison-boutique-hammam-bou-hadjar",
        "name_fr": "Hammam Bou Hadjar",
        "name_ar": "حمام بوحجر",
        "price": 300,
    },
    {
        "commune_code": "livraison-boutique-ain-kihal",
        "name_fr": "Ain Kihal",
        "name_ar": "عين الكيحل",
        "price": 250,
    },
]

WILAYA_BY_CODE = {item["code"]: item for item in ALGERIA_WILAYAS}

HOME_DELIVERY_PRICE_TIERS = [
    (
        400,
        frozenset(
            {
                "02",
                "06",
                "09",
                "13",
                "15",
                "16",
                "23",
                "25",
                "27",
                "31",
                "35",
                "42",
                "46",
                "48",
            }
        ),
    ),
    (
        500,
        frozenset(
            {
                "04",
                "05",
                "10",
                "19",
                "20",
                "21",
                "22",
                "24",
                "26",
                "29",
                "36",
                "38",
                "41",
                "43",
                "44",
            }
        ),
    ),
    (
        600,
        frozenset(
            {
                "03",
                "07",
                "12",
                "14",
                "17",
                "18",
                "28",
                "30",
                "32",
                "34",
                "39",
                "40",
                "45",
                "47",
                "49",
                "51",
                "52",
                "55",
                "57",
                "58",
            }
        ),
    ),
    (
        800,
        frozenset({"01", "08", "11", "33", "37", "50", "53", "54", "56"}),
    ),
]

STOPDESK_DOUBLE_WILAYA_CODES = frozenset({"16", "31"})

STOPDESK_PRICE_OFFSETS = (
    {
        "suffix": "centre",
        "name_fr": "Point central",
        "name_ar": "نقطة مركزية",
        "price_delta": -100,
    },
    {
        "suffix": "secondary",
        "name_fr": "Point secondaire",
        "name_ar": "نقطة ثانوية",
        "price_delta": -50,
    },
)


def get_example_home_delivery_price(code: str) -> int:
    normalized = code.strip().upper()
    for price, codes in HOME_DELIVERY_PRICE_TIERS:
        if normalized in codes:
            return price
    return 600
