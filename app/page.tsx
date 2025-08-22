"use client";

import { useState, useEffect } from "react";
import styles from "./page.module.css";

type Currency = {
  code: string;
  name: string;
};

type HistoryItem = {
  from: string;
  to: string;
  amount: number;
  result: number;
};

export default function Home() {
  const [amount, setAmount] = useState(1);
  const [fromCurrency, setFromCurrency] = useState("USD");
  const [toCurrency, setToCurrency] = useState("JPY");
  const [result, setResult] = useState<number | null>(null);
  const [currencies, setCurrencies] = useState<Currency[]>([]);
  const [searchFrom, setSearchFrom] = useState("");
  const [searchTo, setSearchTo] = useState("");
  const [favorites, setFavorites] = useState<Currency[]>([]);
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [showFromDropdown, setShowFromDropdown] = useState(false);
  const [showToDropdown, setShowToDropdown] = useState(false);

  const API_KEY = process.env.NEXT_PUBLIC_EXCHANGE_API_KEY;

  useEffect(() => {
    fetch(`https://v6.exchangerate-api.com/v6/${API_KEY}/codes`)
      .then(res => res.json())
      .then(data => {
        if (data && data.supported_codes) {
          const list = data.supported_codes.map((item: any) => ({
            code: item[0],
            name: item[1],
          }));
          setCurrencies(list);
          const defaultFrom = list.find((c: Currency) => c.code === "USD")?.name || "USD";
          const defaultTo = list.find((c: Currency) => c.code === "JPY")?.name || "JPY";
          setSearchFrom(defaultFrom);
          setSearchTo(defaultTo);
        }
      });

    const storedFav = JSON.parse(localStorage.getItem("favorites") || "[]");
    const storedHist = JSON.parse(localStorage.getItem("history") || "[]");
    setFavorites(storedFav);
    setHistory(storedHist);
  }, [API_KEY]);

  const convertCurrency = async () => {
    const res = await fetch(
      `https://v6.exchangerate-api.com/v6/${API_KEY}/pair/${fromCurrency}/${toCurrency}/${amount}`
    );
    const data = await res.json();
    if (data && data.conversion_result) {
      setResult(data.conversion_result);

      const newHist = [
        { from: fromCurrency, to: toCurrency, amount, result: data.conversion_result },
        ...history,
      ].slice(0, 10);
      setHistory(newHist);
      localStorage.setItem("history", JSON.stringify(newHist));
    }
  };

  const addFavorite = () => {
    const fav = { code: fromCurrency, name: currencies.find((c: Currency) => c.code === fromCurrency)?.name || fromCurrency };
    if (!favorites.some(f => f.code === fav.code)) {
      const newFav = [...favorites, fav];
      setFavorites(newFav);
      localStorage.setItem("favorites", JSON.stringify(newFav));
    }
  };

  const clearHistory = () => {
    setHistory([]);
    localStorage.setItem("history", JSON.stringify([]));
  };

  const swapCurrencies = () => {
    const temp = fromCurrency;
    setFromCurrency(toCurrency);
    setToCurrency(temp);

    const fromName = currencies.find((c: Currency) => c.code === toCurrency)?.name || toCurrency;
    const toName = currencies.find((c: Currency) => c.code === temp)?.name || temp;
    setSearchFrom(fromName);
    setSearchTo(toName);
    convertCurrency();
  };

  const filteredFrom = currencies.filter(c =>
    c.code.toLowerCase().includes(searchFrom.toLowerCase()) ||
    c.name.toLowerCase().includes(searchFrom.toLowerCase())
  );
  const filteredTo = currencies.filter(c =>
    c.code.toLowerCase().includes(searchTo.toLowerCase()) ||
    c.name.toLowerCase().includes(searchTo.toLowerCase())
  );

  return (
    <div className={styles.page}>
      <div className={styles.container}>
        <h1 className={styles.title}>Currency Converter</h1>

        <div className={styles.form}>
          <input
            type="number"
            value={amount}
            onChange={e => setAmount(Number(e.target.value))}
            className={styles.amountInput}
          />

          <div className={styles.selectContainer}>
            <input
              placeholder="Search currency..."
              value={searchFrom}
              onFocus={() => {
                setSearchFrom("");
                setShowFromDropdown(true);
              }}
              onBlur={() => setTimeout(() => setShowFromDropdown(false), 200)}
              onChange={e => setSearchFrom(e.target.value)}
              className={styles.searchInput}
            />
            {showFromDropdown && (
              <div className={styles.customSelect}>
                {filteredFrom.map(c => (
                  <div
                    key={c.code}
                    className={styles.option}
                    onMouseDown={() => {
                      setFromCurrency(c.code);
                      setSearchFrom(`${c.code} - ${c.name}`);
                      setShowFromDropdown(false);
                      convertCurrency();
                    }}
                  >
                    {c.code} - {c.name}
                  </div>
                ))}
              </div>
            )}
          </div>

          <button className={styles.swapBtn} onClick={swapCurrencies}>⇄</button>

          <div className={styles.selectContainer}>
            <input
              placeholder="Search currency..."
              value={searchTo}
              onFocus={() => {
                setSearchTo("");
                setShowToDropdown(true);
              }}
              onBlur={() => setTimeout(() => setShowToDropdown(false), 200)}
              onChange={e => setSearchTo(e.target.value)}
              className={styles.searchInput}
            />
            {showToDropdown && (
              <div className={styles.customSelect}>
                {filteredTo.map(c => (
                  <div
                    key={c.code}
                    className={styles.option}
                    onMouseDown={() => {
                      setToCurrency(c.code);
                      setSearchTo(`${c.code} - ${c.name}`);
                      setShowToDropdown(false);
                      convertCurrency();
                    }}
                  >
                    {c.code} - {c.name}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className={styles.buttons}>
            <button className={styles.convertBtn} onClick={convertCurrency}>Convert</button>
            <button className={styles.convertBtn} onClick={addFavorite}>Add Favorite</button>
          </div>
        </div>

        {result && (
          <div className={styles.result}>
            {amount} {fromCurrency} = {result.toFixed(2)} {toCurrency}
          </div>
        )}

        {favorites.length > 0 && (
          <div className={styles.section}>
            <h2>Favorites</h2>
            <div className={styles.favContainer}>
              {favorites.map((f, idx) => (
                <button
                  key={idx}
                  className={styles.convertBtn}
                  onClick={() => {
                    setFromCurrency(f.code);
                    const selected = currencies.find((c: Currency) => c.code === f.code);
                    if (selected) setSearchFrom(`${selected.code} - ${selected.name}`);
                    convertCurrency();
                  }}
                >
                  {f.code} - {f.name}
                </button>
              ))}
            </div>
          </div>
        )}

        {history.length > 0 && (
          <div className={styles.section}>
            <h2>History</h2>
            {history.map((h, idx) => (
              <div key={idx} className={styles.historyItem}>
                {h.amount} {h.from} → {h.result.toFixed(2)} {h.to}
              </div>
            ))}
            <button onClick={clearHistory} className={styles.clearBtn}>Clear History</button>
          </div>
        )}
      </div>
    </div>
  );
}