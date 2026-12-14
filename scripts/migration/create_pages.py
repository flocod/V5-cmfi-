#!/usr/bin/env python3
"""
Crée dans Ghost les pages manquantes du site (liens du footer et du menu mobile) :
  qui-sommes-nous, nous-ecrire, cgu, politique-de-confidentialite,
  notre-vision, notre-but, notre-mission, notre-ministere, notre-histoire, le-fondateur

Contenus rédigés en français à partir du site officiel https://cmfinternational.org/.
Idempotent : une page dont le slug existe déjà est ignorée.

Usage : python scripts/migration/create_pages.py
"""
import base64
import hashlib
import hmac
import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))

try:
    sys.stdout.reconfigure(encoding="utf-8")
except Exception:  # noqa: BLE001
    pass


def load_env():
    env = {}
    for name in (".env.migration", ".env.local"):
        path = os.path.join(ROOT, name)
        if os.path.exists(path):
            for line in open(path, encoding="utf-8"):
                line = line.strip()
                if line and not line.startswith("#") and "=" in line:
                    k, v = line.split("=", 1)
                    env.setdefault(k.strip(), v.strip())
    return env


ENV = load_env()
BASE = ENV.get("GHOST_API_URL", "https://cms.cmfidouala.com").rstrip("/")
ADMIN_KEY = ENV.get("GHOST_ADMIN_API_KEY", "")


def jwt_token():
    kid, secret = ADMIN_KEY.split(":")
    now = int(time.time())

    def b64(data):
        return base64.urlsafe_b64encode(data).rstrip(b"=")

    header = b64(json.dumps({"alg": "HS256", "typ": "JWT", "kid": kid}, separators=(",", ":")).encode())
    payload = b64(json.dumps({"iat": now, "exp": now + 300, "aud": "/admin/"}, separators=(",", ":")).encode())
    sig = b64(hmac.new(bytes.fromhex(secret), header + b"." + payload, hashlib.sha256).digest())
    return (header + b"." + payload + b"." + sig).decode()


def api(path, method="GET", body=None, query=""):
    url = f"{BASE}/ghost/api/admin/{path.lstrip('/')}{query}"
    data = json.dumps(body).encode() if body is not None else None
    headers = {"Authorization": "Ghost " + jwt_token(), "Content-Type": "application/json", "Accept-Version": "v6.0"}
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=60) as r:
            raw = r.read()
            return json.loads(raw) if raw else {}
    except urllib.error.HTTPError as e:
        raise RuntimeError(f"{method} {path} -> HTTP {e.code}: {e.read().decode(errors='replace')[:300]}")


# ---------------------------------------------------------------------------
# CONTENUS DES PAGES (français, adaptés de cmfinternational.org)
# ---------------------------------------------------------------------------

PAGES = [
    {
        "slug": "qui-sommes-nous",
        "title": "Qui sommes-nous ?",
        "excerpt": "La Communauté Missionnaire Chrétienne Internationale (CMCI / CMFI) — une communauté mondiale liée au Seigneur Jésus, appelée à porter tout l'Évangile au monde entier.",
        "html": """
<p>La <strong>Communauté Missionnaire Chrétienne Internationale</strong> (CMCI — également connue sous son nom international, <em>Christian Missionary Fellowship International</em>, CMFI) est une communauté mondiale liée au Seigneur Jésus, appelée à porter tout l'Évangile au monde entier.</p>

<h2>La Province Spirituelle de Douala</h2>
<p>L'Église de Douala est une base auxiliaire de la Communauté Missionnaire Chrétienne Internationale, selon les prophéties données par le Frère Zacharias Tanee Fomum et les instructions reçues du Leader lors des retraites des leaders. Elle rassemble les assemblées, les départements et les œuvres de la CMCI dans la ville de Douala et ses environs.</p>

<h2>Notre histoire en bref</h2>
<p>En <strong>mai 1975</strong>, Dieu a mis sur nos cœurs le fardeau d'apporter le message de l'amour sauveur de Dieu aux habitants de Yaoundé et du Cameroun. Nous avons obéi et commencé cette œuvre. Par la grâce de Dieu, le travail s'est étendu à travers le pays, puis aux nations : nous croyons que l'Évangile doit atteindre <strong>250 nations d'ici l'an 2065</strong>.</p>

<h2>Nos repères</h2>
<ul>
<li><a href="/page/notre-but">Notre But</a> — la concrétisation de la vision</li>
<li><a href="/page/notre-histoire">Notre Histoire</a> — de Yaoundé en 1975 aux nations</li>
<li><a href="/page/notre-vision">Notre Vision</a> — être comme Jésus dans son être, son faire et sa possession</li>
<li><a href="/page/notre-mission">Notre Mission</a> — tout l'Évangile pour tout l'homme, par toute l'Église, à tout le monde, par tous les moyens</li>
<li><a href="/page/notre-ministere">Notre Ministère</a> — toutes les ressources que Dieu nous a données pour accomplir la Grande Mission</li>
<li><a href="/page/le-fondateur">Notre Fondateur</a> — le Professeur Zacharias Tanee Fomum (1945 – 2009)</li>
</ul>

<blockquote><p>« Nous sommes une communauté liée au Seigneur Jésus et liée les uns aux autres, allant vers ceux qui ne sont pas encore liés au Seigneur Jésus-Christ. »</p></blockquote>

<p>Vous souhaitez nous contacter ou rejoindre la communauté ? Rendez-vous sur la page <a href="/page/nous-ecrire">Nous écrire</a>.</p>
""",
    },
    {
        "slug": "notre-histoire",
        "title": "Notre Histoire",
        "excerpt": "En mai 1975, Dieu a mis sur nos cœurs le fardeau d'apporter le message de l'amour sauveur de Dieu aux habitants de Yaoundé et du Cameroun.",
        "html": """
<p>En <strong>mai 1975</strong>, Dieu a mis sur nos cœurs le fardeau d'apporter le message de l'amour sauveur de Dieu aux habitants de Yaoundé et du Cameroun. Nous avons obéi et commencé cette œuvre et, par la grâce de Dieu, nous avons progressé à Yaoundé et dans plusieurs villes du Cameroun.</p>

<p>Plus tard, à travers une vision donnée à un Juif, à travers une vision donnée à des croyants réunis pour prier aux États-Unis d'Amérique, et à travers ce que le Seigneur nous disait, nous avons pleinement compris que nous devions porter l'Évangile à <strong>250 nations</strong>, sur les six continents du monde, d'ici l'an <strong>2065</strong>.</p>

<h2>Une communauté de serviteurs aimants</h2>
<p>La conscience de ce que cela signifiait n'a cessé de grandir en nous, et le fardeau s'est accru. Par l'œuvre du Saint-Esprit en nous, nous sommes maintenant un groupe de frères et sœurs qui déposons tout aux pieds de Jésus et qui nous efforçons d'aimer le Seigneur, de nous aimer les uns les autres, d'aimer tous les croyants et d'aimer tous les êtres humains.</p>

<h2>Un mouvement qui fait des disciples</h2>
<p>Nous nous sentons poussés à utiliser tous les moyens disponibles pour proclamer à tout être humain la repentance envers Dieu et la foi au Seigneur Jésus-Christ, et pour apporter notre contribution aux autres frères dans cet effort. Nous nous sentons poussés à faire des disciples pour le Seigneur Jésus et à aider les autres à en faire aussi, afin de contribuer, par la grâce de Dieu, aux desseins mondiaux de Dieu dans notre génération.</p>

<blockquote><p>« Nous sommes une communauté liée au Seigneur Jésus et liée les uns aux autres, allant vers ceux qui ne sont pas encore liés au Seigneur Jésus-Christ. Nous t'invitons à t'unir à nous, avec tout ce que tu as, afin que la planète retourne à son Propriétaire légitime. »</p></blockquote>

<p>Découvrez aussi <a href="/page/notre-vision">Notre Vision</a> et <a href="/page/notre-but">Notre But</a>.</p>
""",
    },
    {
        "slug": "notre-vision",
        "title": "Notre Vision",
        "excerpt": "Être comme Jésus dans son être, son faire et sa possession.",
        "html": """
<p><strong>Notre vision : être comme Jésus</strong> — dans son être, son faire et sa possession.</p>

<ul>
<li>Amener les autres à être comme Jésus ;</li>
<li>Amener les localités à être comme Jésus ;</li>
<li>Amener les nations à être comme Jésus ;</li>
<li>Amener les générations à être comme Jésus.</li>
</ul>

<p>Afin que…</p>

<blockquote><p>« Car la terre sera remplie de la connaissance de la gloire de l'Éternel, comme le fond des mers par les eaux qui le couvrent. »<br><em>Habacuc 2 : 14</em></p></blockquote>

<p>Voir aussi <a href="/page/notre-but">Notre But</a> et <a href="/page/notre-mission">Notre Mission</a>.</p>
""",
    },
    {
        "slug": "notre-but",
        "title": "Notre But",
        "excerpt": "La concrétisation de la vision : 1 milliard de disciples, 250 nations, 25 millions d'églises de maison d'ici 2065.",
        "html": """
<p><strong>Notre but : la concrétisation de la vision.</strong></p>

<h2>Notre but en chiffres clés</h2>
<ul>
<li><strong>25 millions</strong> d'églises de maison</li>
<li><strong>1 milliard</strong> de disciples</li>
<li><strong>250</strong> nations</li>
<li>Échéance : <strong>2065</strong></li>
</ul>

<h2>Le Fruit et la Forme</h2>
<p>Amener <strong>1 milliard de personnes issues de 250 nations</strong> à connaître Jésus-Christ comme Seigneur et Sauveur, à être formées pour lui obéir en toutes choses, et à être organisées en <strong>25 millions d'églises de maison d'ici l'an 2065</strong>.</p>

<h2>L'annonce</h2>
<p>Prêcher l'Évangile à toute personne vivante de notre génération, afin que <strong>10 milliards de personnes</strong> soient atteintes par la puissance du Saint-Esprit, en utilisant tous les moyens de communication — nos livres, nos tracts, nos magazines, nos CD, nos DVD, notre radio, notre télévision et Internet — de la manière la plus urgente.</p>

<h2>Le Débordement</h2>
<p>Coopérer avec Dieu, par le jeûne et l'intercession, pour un réveil mondial qui ébranle la terre et glorifie Christ dans notre génération, afin de hâter le prochain retour de notre Seigneur Jésus-Christ pour son Épouse qui se prépare.</p>

<p>Découvrez aussi <a href="/page/notre-vision">Notre Vision</a> et <a href="/page/notre-mission">Notre Mission</a>.</p>
""",
    },
    {
        "slug": "notre-mission",
        "title": "Notre Mission",
        "excerpt": "Tout l'Évangile pour tout l'homme, par toute l'Église, à tout le monde, par tous les moyens.",
        "html": """
<blockquote><p><strong>Tout l'Évangile pour tout l'homme, par toute l'Église, à tout le monde, par tous les moyens.</strong></p></blockquote>

<p>Ces exigences s'imposent à tous ceux qui font partie de la Communauté Missionnaire Chrétienne Internationale :</p>

<ul>
<li><strong>Mouvement de gagnement d'âmes</strong> — il n'y aura jamais d'étape où gagner des âmes ne fera pas partie de notre œuvre ; c'est une tâche permanente qui concerne chacun.</li>
<li><strong>Mouvement d'implantation d'églises</strong> — un travail permanent et perpétuel pour tous : tout ce que nous faisons doit aboutir à implanter une nouvelle église, à bâtir une église existante ou à la fortifier.</li>
<li><strong>Mouvement de formation de disciples</strong> — nous sommes disciples de Jésus-Christ et nous faisons des disciples pour Jésus-Christ.</li>
<li><strong>Mouvement de prière</strong> — il n'est rien que nous faisons sans le prier : Dieu n'a rien résolu que nous puissions accomplir sans la prière.</li>
<li><strong>Mouvement de jeûne</strong> — tant que l'ennemi est sur le chemin, le jeûne demeure l'arme principale pour le combattre.</li>
<li><strong>Mouvement d'intercession</strong> — nous prions pour les villes, les nations et notre génération ; nous recherchons le bien du pays où nous vivons.</li>
<li><strong>Mouvement de réveil et de sainteté</strong> — aider chacun à construire une relation vivante et personnelle avec Jésus.</li>
<li><strong>Mouvement de signes, de prodiges et de miracles</strong> — partie intégrante de l'Évangile, qui ne cessera jamais.</li>
<li><strong>Mouvement d'actions de grâces, de louange et d'adoration</strong> — célébration et adoration continues de notre Seigneur en esprit et en vérité.</li>
<li><strong>Mouvement missionnaire</strong> — un mouvement missionnaire national et international : nous continuerons à former et à envoyer des missionnaires.</li>
<li><strong>Mouvement de littérature chrétienne</strong> — la production et la distribution de littérature chrétienne ne s'arrêteront pas.</li>
<li><strong>Mouvement de croissance d'églises</strong> — nos églises grandiront toujours.</li>
</ul>

<p>Voir aussi <a href="/page/notre-ministere">Notre Ministère</a>.</p>
""",
    },
    {
        "slug": "notre-ministere",
        "title": "Notre Ministère",
        "excerpt": "Toutes les ressources que Dieu nous a données pour accomplir la Grande Mission.",
        "html": """
<p><strong>Toutes les ressources que Dieu nous a données pour accomplir la Grande Mission</strong> — douze expressions clés d'un service qui travaille ensemble pour l'avancement du Royaume :</p>

<ul>
<li><strong>Les Modèles</strong> — les leaders qui sont des modèles, le modèle du leader fondateur et tous ceux en qui Dieu a produit ce qu'il veut produire en nous.</li>
<li><strong>Les Missionnaires</strong> — Dieu nous les a donnés pour faire l'œuvre, accomplir le but et réaliser la vision.</li>
<li><strong>Les Hommes</strong> — tous ceux que Dieu nous a donnés : leaders, églises de maison, responsables à différents niveaux, ouvriers qui gagnent des âmes.</li>
<li><strong>Les Ministères</strong> — les ministères que Dieu a suscités parmi nous, avec leurs dons et leurs onctions particulières.</li>
<li><strong>Les Miracles</strong> — les signes, les prodiges, les délivrances et la main de Dieu manifestée parmi nous.</li>
<li><strong>Le Message</strong> — l'enseignement que Dieu nous a donné, l'obéissance que nous avons pratiquée et les révélations qui ont abondé parmi nous.</li>
<li><strong>Le Matériel</strong> — tracts, CD, livres, magazines et toute la littérature que nous pouvons utiliser.</li>
<li><strong>Les Moyens</strong> — la radio, la télévision, Internet, le téléphone, les applications, les SMS, la musique : tous les moyens que Dieu nous a donnés pour faire l'œuvre.</li>
<li><strong>Les Méthodes</strong> — la prière (chaînes de prière, maisons de prière…), le jeûne, l'enseignement, les bonnes œuvres, l'humanitaire, la formation de disciples, l'implantation d'églises.</li>
<li><strong>Les Missions</strong> — ceux qui partent pour faire avancer l'œuvre.</li>
<li><strong>Les Mouvements</strong> — les mouvements permanents que nous développons, car ils sont essentiels à l'accomplissement du but.</li>
<li><strong>Et tous les « Plus »</strong> — tout ce que Dieu ajoutera encore : plus d'hommes, plus de ministères, plus de donateurs, plus de dons, plus de miracles…</li>
</ul>

<p>Voir aussi <a href="/page/notre-mission">Notre Mission</a>.</p>
""",
    },
    {
        "slug": "le-fondateur",
        "title": "Notre Fondateur — Professeur Zacharias Tanee Fomum",
        "excerpt": "Professeur Zacharias Tanee Fomum (1945 – 2009) : homme de science, homme de Dieu, serviteur joyeux, fondateur de la CMCI.",
        "html": """
<p class="has-text-align-center"><strong>1945 — 2009</strong></p>

<p>Tout au long des <strong>53 années</strong> pendant lesquelles il a connu et servi le Seigneur Jésus-Christ, le <strong>Professeur Zacharias Tanee Fomum</strong> s'est senti appelé et a cherché avec ferveur à fournir un modèle à l'Église, aux croyants en Christ en général et, en particulier, à ceux qui étaient sous son leadership immédiat.</p>

<h2>L'homme de science</h2>
<p>Chimiste organicien de formation, il a été professeur à l'Université de Yaoundé et a marqué le monde scientifique par ses travaux, avant de choisir de servir pleinement le Seigneur.</p>

<h2>L'homme de Dieu</h2>
<p>Converti et rempli du Saint-Esprit, il a consacré sa vie à la prière, au jeûne, à l'évangélisation, à la formation de disciples et à l'implantation d'églises. Il est le fondateur de la Communauté Missionnaire Chrétienne Internationale (CMCI / CMFI), aujourd'hui présente dans de nombreux pays.</p>

<h2>Le ministre de la Parole</h2>
<p>Auteur de très nombreux livres chrétiens — plus de 500 titres diffusés en plus de 30 langues —, il a mis la littérature au service de l'Évangile. Sa vie de prière et de jeûne, son enseignement et son exemple continuent d'inspirer des générations de croyants.</p>

<blockquote><p>« Fournir un modèle à l'Église » — tel a été le mot d'ordre de toute sa vie.</p></blockquote>

<p>Pour aller plus loin, consultez la page officielle qui lui est consacrée sur le site international : <a href="https://cmfinternational.org/founder" target="_blank" rel="noopener">cmfinternational.org/founder</a>.</p>
""",
    },
    {
        "slug": "nous-ecrire",
        "title": "Nous écrire",
        "excerpt": "Contactez la CMFI Douala : adresse, téléphones, e-mails, WhatsApp.",
        "html": """
<p>L'équipe de la <strong>CMFI Douala</strong> est à votre écoute. N'hésitez pas à nous contacter pour toute question, demande de prière, information sur les cultes ou sur la vie de la communauté.</p>

<h2>Coordonnées</h2>
<ul>
<li><strong>Adresse :</strong> Douala – Cameroun, Ndogsimbi, rue en pavé à 100 mètres du collège Bénédicte</li>
<li><strong>Téléphones :</strong> <a href="tel:+237677551174">(+237) 677 551 174</a> · <a href="tel:+237696427343">(+237) 696 427 343</a> · <a href="tel:+237697132706">(+237) 670 139 139</a> · <a href="tel:+237675897995">(+237) 699 139 139</a></li>
<li><strong>E-mail :</strong> <a href="mailto:contact@cmfidouala.com">contact@cmfidouala.com</a> · <a href="mailto:leaderoffice@cmfidouala.com">leaderoffice@cmfidouala.com</a> · <a href="mailto:websupport@cmfidouala.com">websupport@cmfidouala.com</a></li>
<li><strong>WhatsApp :</strong> <a href="https://wa.me/237677551174" target="_blank" rel="noopener">+237 677 551 174</a></li>
<li><strong>Facebook :</strong> <a href="https://web.facebook.com/Rtvcdoual" target="_blank" rel="noopener">RVC Douala</a></li>
</ul>

<h2>Radio et site international</h2>
<ul>
<li>Écoutez les radios <strong>RVC</strong> (Radio Voice of the Cross) directement depuis le site, via le bouton <strong>RVC</strong> en haut de page.</li>
<li>Site international de la CMCI : <a href="https://cmfinternational.org/" target="_blank" rel="noopener">cmfinternational.org</a></li>
</ul>

<p>Pour découvrir la communauté, consultez la page <a href="/page/qui-sommes-nous">Qui sommes-nous ?</a>.</p>
""",
    },
    {
        "slug": "cgu",
        "title": "Conditions générales d'utilisation",
        "excerpt": "Conditions générales d'utilisation du site cmfidouala.com.",
        "html": """
<p><em>Dernière mise à jour : décembre 2026</em></p>

<h2>1. Objet</h2>
<p>Les présentes conditions générales d'utilisation (CGU) encadrent l'accès et l'utilisation du site <strong>cmfidouala.com</strong> (le « Site »), portail d'information de la Communauté Missionnaire Chrétienne Internationale de Douala (la « CMFI Douala »). En accédant au Site, vous acceptez sans réserve les présentes CGU.</p>

<h2>2. Accès au site</h2>
<p>Le Site est accessible gratuitement, 24 heures sur 24 et 7 jours sur 7, sauf interruption programmée ou nécessaire pour maintenance. La CMFI Douala ne peut être tenue responsable des interruptions ou des indisponibilités du réseau ou des équipements.</p>

<h2>3. Contenus et propriété intellectuelle</h2>
<p>L'ensemble des contenus publiés sur le Site (articles, textes, photographies, affiches, logos, marques et éléments graphiques) est protégé par les règles relatives à la propriété intellectuelle. Toute reproduction, représentation ou diffusion, totale ou partielle, sans autorisation préalable écrite de la CMFI Douala est interdite, sauf partage à des fins personnelles et non commerciales avec mention de la source.</p>

<h2>4. Utilisation du Site</h2>
<p>L'utilisateur s'engage à ne pas porter atteinte au bon fonctionnement du Site, à ne pas tenter d'en contourner la sécurité et à ne pas publier, transmettre ou diffuser par son intermédiaire des contenus illicites, diffamatoires ou contraires aux bonnes mœurs.</p>

<h2>5. Responsabilité</h2>
<p>Les informations diffusées sur le Site le sont à titre d'information et sont susceptibles d'évoluer (dates, horaires, programmes d'événements). La CMFI Douala s'efforce d'assurer leur exactitude mais ne saurait être tenue responsable d'erreurs, d'omissions ou d'une éventuelle indisponibilité. Les liens vers des sites tiers sont fournis à titre indicatif ; la CMFI Douala n'exerce aucun contrôle sur ces sites et décline toute responsabilité quant à leur contenu.</p>

<h2>6. Données personnelles</h2>
<p>Le traitement des données personnelles est décrit dans notre <a href="/page/politique-de-confidentialite">Politique de confidentialité</a>.</p>

<h2>7. Droit applicable</h2>
<p>Les présentes CGU sont soumises au droit camerounais. En cas de litige, les tribunaux compétents de Douala seront seuls saisis.</p>

<h2>8. Contact</h2>
<p>Pour toute question relative aux présentes CGU, écrivez-nous à <a href="mailto:contact@cmfidouala.com">contact@cmfidouala.com</a> ou consultez la page <a href="/page/nous-ecrire">Nous écrire</a>.</p>
""",
    },
    {
        "slug": "politique-de-confidentialite",
        "title": "Politique de confidentialité",
        "excerpt": "Politique de confidentialité du site cmfidouala.com.",
        "html": """
<p><em>Dernière mise à jour : décembre 2026</em></p>

<h2>1. Responsable du traitement</h2>
<p>Le traitement des données collectées sur le site <strong>cmfidouala.com</strong> est effectué par la Communauté Missionnaire Chrétienne Internationale de Douala (CMFI Douala). Contact : <a href="mailto:contact@cmfidouala.com">contact@cmfidouala.com</a>.</p>

<h2>2. Données collectées</h2>
<ul>
<li><strong>Newsletter :</strong> l'adresse e-mail et, le cas échéant, le nom que vous fournissez lors de votre abonnement à la lettre d'information.</li>
<li><strong>Préférences techniques :</strong> votre choix de thème d'affichage (clair / sombre / système) et de langue (français / anglais), enregistrés localement dans votre navigateur.</li>
<li><strong>Données techniques :</strong> les journaux de connexion (adresse IP, date et heure, pages consultées) tenus par notre hébergeur à des fins de sécurité et de bon fonctionnement, lorsque vous utilisez le Site.</li>
</ul>

<h2>3. Finalités</h2>
<p>Ces données servent uniquement à : envoyer la newsletter aux abonnés ; mémoriser vos préférences d'affichage ; assurer la sécurité et la disponibilité du Site ; répondre aux messages qui nous sont adressés.</p>

<h2>4. Conservation</h2>
<p>Les données de la newsletter sont conservées jusqu'à votre désinscription. Les préférences techniques restent dans votre navigateur et disparaissent si vous videz les données du site. Les journaux techniques sont conservés pour une durée limitée conformément aux usages de notre hébergeur.</p>

<h2>5. Partage</h2>
<p>Vos données ne sont ni vendues ni cédées à des tiers. Elles ne sont utilisées que par les personnes habilitées de la CMFI Douala et par nos prestataires techniques (hébergement du site et plateforme de gestion de contenu) pour les seuls besoins décrits ci-dessus.</p>

<h2>6. Vos droits</h2>
<p>Conformément à la réglementation en vigueur, vous disposez d'un droit d'accès, de rectification, de suppression et d'opposition sur vos données. Pour l'exercer, écrivez à <a href="mailto:contact@cmfidouala.com">contact@cmfidouala.com</a>. Chaque newsletter envoyée comporte également un lien de désinscription.</p>

<h2>7. Sécurité</h2>
<p>Nous mettons en œuvre des mesures techniques et organisationnelles raisonnables (connexion chiffrée HTTPS, accès restreint aux outils d'administration) pour protéger vos données contre tout accès non autorisé.</p>

<h2>8. Modifications</h2>
<p>Cette politique peut être mise à jour afin de refléter des évolutions techniques ou réglementaires. La date de dernière mise à jour figure en tête de page.</p>
""",
    },
]


def main():
    if not ADMIN_KEY:
        print("ERREUR : GHOST_ADMIN_API_KEY absent de .env.migration")
        return 1
    print(f"== {len(PAGES)} pages à créer vers {BASE} ==")
    created = skipped = 0
    errors = []
    for page in PAGES:
        slug = page["slug"]
        try:
            found = api("pages/", query=f"?filter=slug:'{urllib.parse.quote(slug)}'&limit=1")
            if found.get("pages"):
                skipped += 1
                print(f"   = {slug} (existe déjà)")
                continue
            body = {
                "pages": [
                    {
                        "title": page["title"],
                        "slug": slug,
                        "html": page["html"],
                        "custom_excerpt": page["excerpt"],
                        "meta_description": page["excerpt"][:160],
                        "status": "published",
                        "visibility": "public",
                    }
                ]
            }
            res = api("pages/?source=html", method="POST", body=body)
            created += 1
            print(f"   + {slug} -> {res['pages'][0]['url']}")
            time.sleep(0.2)
        except Exception as e:  # noqa: BLE001
            errors.append({"slug": slug, "error": str(e)})
            print(f"   ! {slug} ERREUR: {e}")
    print(f"== TERMINÉ : {created} créées, {skipped} déjà présentes, {len(errors)} erreurs ==")
    return 0


if __name__ == "__main__":
    sys.exit(main())
