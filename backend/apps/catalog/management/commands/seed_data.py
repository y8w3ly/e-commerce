from django.contrib.auth.models import User
from django.core.management.base import BaseCommand
from rest_framework.authtoken.models import Token

from apps.catalog.models import Category, CatalogColor, CatalogSize
from apps.shipping.bootstrap import bootstrap_shipping
from apps.shipping.models import (
    AinTemouchentCommuneRate,
    DeliveryService,
    HomeDeliveryRate,
    StopdeskLocation,
    Wilaya,
)


CATEGORY_SEED = [
    {
        "slug": "tops",
        "name_fr": "Hauts",
        "name_ar": "بلوزات",
        "description_fr": "Mailles douces, chemises fluides et essentiels nets.",
        "description_ar": "بلوزات ناعمة وقمصان انسيابية وقطع أساسية أنيقة.",
        "banner_tone": "#E5D2C2",
        "silhouette": "tee",
        "featured": True,
        "visible": True,
    },
    {
        "slug": "pantalons",
        "name_fr": "Pantalons",
        "name_ar": "سراويل",
        "description_fr": "Volumes féminins, tailles marquées, tombé impeccable.",
        "description_ar": "قصات أنثوية وخصر واضح وانسدال متقن.",
        "banner_tone": "#DCCDBC",
        "silhouette": "trouser",
        "featured": True,
        "visible": True,
    },
    {
        "slug": "jupes",
        "name_fr": "Jupes",
        "name_ar": "تنانير",
        "description_fr": "Lignes nettes et matière en mouvement.",
        "description_ar": "خطوط نظيفة وأقمشة تتحرك بانسيابية.",
        "banner_tone": "#E8D9D5",
        "silhouette": "skirt",
        "featured": True,
        "visible": True,
    },
    {
        "slug": "dresses-jumpsuits",
        "name_fr": "Robes et Combinaisons",
        "name_ar": "فساتين وأفروالات",
        "description_fr": "Pièces occasion et daywear dans une palette lumineuse.",
        "description_ar": "قطع للمناسبات واليوميات بألوان مضيئة.",
        "banner_tone": "#DAB8B2",
        "silhouette": "dress",
        "featured": True,
        "visible": True,
    },
    {
        "slug": "outerwear",
        "name_fr": "Vestes et Manteaux",
        "name_ar": "ملابس خارجية",
        "description_fr": "Couches structurées avec douceur et chaleur visuelle.",
        "description_ar": "طبقات منظمة بنعومة ودفء بصري.",
        "banner_tone": "#D5CCBF",
        "silhouette": "coat",
        "featured": True,
        "visible": True,
    },
    {
        "slug": "ensembles",
        "name_fr": "Ensembles",
        "name_ar": "أطقم",
        "description_fr": "Ensembles coordonnés, confort net et allure facile.",
        "description_ar": "أطقم منسقة براحة أنيقة وحضور سهل.",
        "banner_tone": "#CEC1BB",
        "silhouette": "active",
        "featured": False,
        "visible": True,
    },
]

COLOR_SEED = [
    {"slug": "noir", "name_fr": "Noir", "name_ar": "أسود", "hex": "#111111"},
    {"slug": "blanc", "name_fr": "Blanc", "name_ar": "أبيض", "hex": "#FFFFFF"},
    {"slug": "ivoire", "name_fr": "Ivoire", "name_ar": "عاجي", "hex": "#F7F1E5"},
    {"slug": "creme", "name_fr": "Crème", "name_ar": "كريمي", "hex": "#F2E6D3"},
    {"slug": "beige", "name_fr": "Beige", "name_ar": "بيج", "hex": "#D7C5AE"},
    {"slug": "taupe", "name_fr": "Taupe", "name_ar": "تاوب", "hex": "#A38F7D"},
    {"slug": "camel", "name_fr": "Camel", "name_ar": "جملي", "hex": "#BC8A5F"},
    {"slug": "marron", "name_fr": "Marron", "name_ar": "بني", "hex": "#6B4E3D"},
    {"slug": "gris", "name_fr": "Gris", "name_ar": "رمادي", "hex": "#8A8F98"},
    {"slug": "anthracite", "name_fr": "Anthracite", "name_ar": "فحمي", "hex": "#3C4047"},
    {"slug": "bleu-marine", "name_fr": "Bleu marine", "name_ar": "كحلي", "hex": "#22304A"},
    {"slug": "bleu-ciel", "name_fr": "Bleu ciel", "name_ar": "أزرق سماوي", "hex": "#9DB8D5"},
    {"slug": "denim", "name_fr": "Denim", "name_ar": "جينز", "hex": "#476A8A"},
    {"slug": "kaki", "name_fr": "Kaki", "name_ar": "كاكي", "hex": "#8A7B4F"},
    {"slug": "vert-olive", "name_fr": "Vert olive", "name_ar": "زيتوني", "hex": "#7C8559"},
    {"slug": "rose-poudre", "name_fr": "Rose poudré", "name_ar": "وردي باهت", "hex": "#D8A7B3"},
    {"slug": "vieux-rose", "name_fr": "Vieux rose", "name_ar": "وردي قديم", "hex": "#C98C9D"},
    {"slug": "rouge", "name_fr": "Rouge", "name_ar": "أحمر", "hex": "#B33A3A"},
    {"slug": "bordeaux", "name_fr": "Bordeaux", "name_ar": "عنابي", "hex": "#6F1D2E"},
    {"slug": "terracotta", "name_fr": "Terracotta", "name_ar": "تيراكوتا", "hex": "#C96B4B"},
    {"slug": "lilas", "name_fr": "Lilas", "name_ar": "ليلكي", "hex": "#B9A7D8"},
    {"slug": "fuchsia", "name_fr": "Fuchsia", "name_ar": "فوشيا", "hex": "#D84FA3"},
]

SIZE_SEED = [
    {"label": "XS", "group": "alpha"},
    {"label": "S", "group": "alpha"},
    {"label": "M", "group": "alpha"},
    {"label": "L", "group": "alpha"},
    {"label": "XL", "group": "alpha"},
    {"label": "XXL", "group": "alpha"},
    {"label": "36", "group": "numeric"},
    {"label": "38", "group": "numeric"},
    {"label": "40", "group": "numeric"},
    {"label": "42", "group": "numeric"},
    {"label": "44", "group": "numeric"},
    {"label": "46", "group": "numeric"},
    {"label": "48", "group": "numeric"},
    {"label": "50", "group": "numeric"},
]


class Command(BaseCommand):
    help = (
        "Bootstrap an empty database without demo records. "
        "Creates only an admin account if requested."
    )

    def add_arguments(self, parser):
        parser.add_argument(
            "--with-admin",
            action="store_true",
            help="Create a default admin account if it does not exist.",
        )
        parser.add_argument(
            "--with-categories",
            action="store_true",
            help="Create the base storefront categories if they do not exist.",
        )
        parser.add_argument(
            "--with-colors",
            action="store_true",
            help="Create the most common female clothing shop colors if they do not exist.",
        )
        parser.add_argument(
            "--with-sizes",
            action="store_true",
            help="Create the most common catalog sizes if they do not exist.",
        )
        parser.add_argument(
            "--with-shipping",
            action="store_true",
            help=(
                "Bootstrap official wilayas, delivery services, example pricing, "
                "stopdesks, and starter boutique places."
            ),
        )
        parser.add_argument(
            "--username",
            default="admin",
            help="Admin username (default: admin).",
        )
        parser.add_argument(
            "--email",
            default="admin@localhost",
            help="Admin email (default: admin@localhost).",
        )
        parser.add_argument(
            "--password",
            default="change-me",
            help="Admin password (default: change-me).",
        )

    def handle(self, *args, **options):
        self.stdout.write(
            "No demo data is seeded. Database remains empty for manual setup."
        )

        if options["with_categories"]:
            created_count = 0
            for index, item in enumerate(CATEGORY_SEED):
                _, created = Category.objects.get_or_create(
                    slug=item["slug"],
                    defaults={
                        **item,
                        "sort_order": index,
                    },
                )
                if created:
                    created_count += 1
            self.stdout.write(
                self.style.SUCCESS(
                    f"Categories ready. Created {created_count}, total {Category.objects.count()}."
                )
            )
        else:
            self.stdout.write(
                self.style.WARNING(
                    "Skipped categories. Use --with-categories to create them."
                )
            )

        if options["with_colors"]:
            created_count = 0
            for index, item in enumerate(COLOR_SEED):
                _, created = CatalogColor.objects.get_or_create(
                    slug=item["slug"],
                    defaults={
                        "name_fr": item["name_fr"],
                        "name_ar": item["name_ar"],
                        "hex": item["hex"],
                        "active": True,
                        "sort_order": index,
                    },
                )
                if created:
                    created_count += 1
            self.stdout.write(
                self.style.SUCCESS(
                    f"Colors ready. Created {created_count}, total {CatalogColor.objects.count()}."
                )
            )
        else:
            self.stdout.write(
                self.style.WARNING(
                    "Skipped colors. Use --with-colors to create the common color set."
                )
            )

        if options["with_sizes"]:
            created_count = 0
            for index, item in enumerate(SIZE_SEED):
                _, created = CatalogSize.objects.update_or_create(
                    label=item["label"],
                    defaults={
                        "label_fr": item["label"],
                        "label_ar": "",
                        "group": item["group"],
                        "active": True,
                        "sort_order": index,
                    },
                )
                if created:
                    created_count += 1
            self.stdout.write(
                self.style.SUCCESS(
                    f"Sizes ready. Created {created_count}, total {CatalogSize.objects.count()}."
                )
            )
        else:
            self.stdout.write(
                self.style.WARNING(
                    "Skipped sizes. Use --with-sizes to create the common size set."
                )
            )

        if options["with_shipping"]:
            summary = bootstrap_shipping()
            self.stdout.write(
                self.style.SUCCESS(
                    "Shipping ready. "
                    f"Created {summary['wilayas_created']} wilayas, "
                    f"{summary['services_created']} services, "
                    f"{summary['communes_created']} Ain Temouchent places, "
                    f"{summary['home_rates_created']} home rates, "
                    f"{summary['stopdesks_created']} stopdesks. "
                    f"Totals: {Wilaya.objects.count()} wilayas, "
                    f"{DeliveryService.objects.count()} services, "
                    f"{AinTemouchentCommuneRate.objects.count()} boutique places, "
                    f"{HomeDeliveryRate.objects.count()} home rates, "
                    f"{StopdeskLocation.objects.count()} stopdesks."
                )
            )
        else:
            self.stdout.write(
                self.style.WARNING(
                    "Skipped shipping bootstrap. Use --with-shipping to create official wilayas and starter delivery data."
                )
            )

        if not options["with_admin"]:
            self.stdout.write(
                self.style.WARNING(
                    "Skipped admin creation. Use --with-admin to create one."
                )
            )
            return

        username = options["username"].strip()
        email = options["email"].strip()
        password = options["password"]

        user, created = User.objects.get_or_create(
            username=username,
            defaults={"email": email, "is_staff": True, "is_superuser": True},
        )
        if created:
            user.set_password(password)
            user.save()
            self.stdout.write(
                self.style.SUCCESS(
                    f"Created admin user: {username} ({email})"
                )
            )
        else:
            self.stdout.write(
                self.style.WARNING(
                    f"Admin user '{username}' already exists. Keeping current credentials."
                )
            )

        Token.objects.get_or_create(user=user)
        self.stdout.write(self.style.SUCCESS("Bootstrap complete."))
