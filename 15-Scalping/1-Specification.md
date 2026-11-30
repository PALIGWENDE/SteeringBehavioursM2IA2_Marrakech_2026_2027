# 15-Scalping — Étude de scalping sur des minutes réelles (piste abandonnée)

## Consigne

Appliquer la méthode (réseau de neurones + algorithme génétique du prof) au **scalping**, puis : se
spécialiser dans la **hausse** (n'acheter que pendant les tendances haussières) ; baser le travail sur les
**stratégies de scalping connues** et le **price action**. Décision finale de l'utilisateur : **abandonner la piste**.

**Pas un conseil financier.**

## Données

12 mois de bougies 1 minute BTCUSDT (nov. 2025 → oct. 2026, 525 600 minutes), archives publiques
data.binance.vision, converties en CSV compacts dans `donnees/` : date, cours, haut, bas, volume, part d'achats
agressifs.

## Fichiers

| Fichier | Rôle |
|---|---|
| `serieMinutes.js` | Capteurs (rendements 1/2/5/15/60 min, volume, pression acheteuse, volatilité, fourchette, heure) et **détecteur de hausse** (moyenne 24 h montante, marge 0,2 %, réexaminé toutes les heures) |
| `backtestMinutes.js` | Backtest minute par minute avec frais ; **point mort** = gain avant frais / volume échangé |
| `reseauRapide.js` | Réseau de neurones en JS pur (même calcul que TensorFlow, ~100× plus rapide) |
| `laboScalping.js` | Walk-forward par semaines (entraînement 5 jours, validation 2 jours, test la semaine suivante) ; option `filtre: 'hausse'` |
| `reglesScalping.js` | Références : acheter et garder, garder pendant la hausse, suivre la tendance 15 min, contre le mouvement 5 min |
| `strategiesScalping.js` | 10 stratégies connues : pullback EMA, retour VWAP, RSI(2) de Connors, cassure avec volume, flux acheteur ; price action sur bougies 5 min : pin bar, avalement haussier, inside bar, cassure + retest, structure haussière |
| `sketch.js` | Le laboratoire en direct : semaine en cours, bande jaune = hausse détectée, courbes après frais, point mort comparé aux frais réels |

## Résultats

- **Réseau, sans frais, 3 mois** : +13,7 % mais point mort 0,0005 % par ordre (200× sous les frais standard).
- **Réseau « hausse seulement »** : ≈ 0 % ; « garder pendant la hausse » fait +13 % sans frais, +2,6 % à 0,1 %.
- **10 stratégies connues, 12 mois, réglages classiques** (acheter et garder : −25 %, le Bitcoin a baissé) :

| Stratégie | Sans frais | 0,02 % | 0,1 % |
|---|---|---|---|
| RSI(2) de Connors | +26 % | −100 % | −100 % |
| Avalement haussier | +11 % | −41 % | −95 % |
| Toutes les autres | −4 % à −35 % | −76 % à −90 % | −92 % à −100 % |

Gain moyen par trade des meilleures : 0,001 % à 0,008 %, contre 0,04 % à 0,2 % de frais par aller-retour.
L'optimisation des réglages par algorithme génétique a été lancée puis arrêtée (piste abandonnée).

## Conclusion

Aucune stratégie de scalping testée n'est rentable aux frais d'un particulier. Les robots qui gagnent en
scalping sont surtout des teneurs de marché professionnels (frais nuls ou payés, carnet d'ordres, microsecondes).
