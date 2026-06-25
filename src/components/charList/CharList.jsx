import { useState, useEffect, useRef, useCallback } from "react";
import PropTypes from "prop-types";
import Spinner from "../spinner/Spinner";
import ErrorMessage from "../errorMessage/ErrorMessage";
import "./charList.scss";
import MarvelService from "../../services/MarvelService";

const CharList = ({ onCharSelected }) => {
  const [chars, setChars] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [newItemLoading, setNewItemLoading] = useState(false);
  const [offset, setOffset] = useState(0);
  const [charEnded, setCharEnded] = useState(false);
  const [selectedCharId, setSelectedCharId] = useState(null);

  const marvelService = useRef(new MarvelService()).current;

  const onError = useCallback(() => {
    setError(true);
    setLoading(false);
    setNewItemLoading(false);
  }, []);

  const onCharsLoaded = useCallback((newChars, currentOffset) => {
    const ended = newChars.length < 9;
    const updatedOffset = currentOffset + 9;

    setChars((prevChars) => {
      const updatedState = {
        chars: [...prevChars, ...newChars],
        offset: updatedOffset,
        charEnded: ended,
      };

      localStorage.setItem("charList", JSON.stringify(updatedState));

      return updatedState.chars;
    });

    setLoading(false);
    setNewItemLoading(false);
    setOffset(updatedOffset);
    setCharEnded(ended);
  }, []);

  const onRequest = useCallback(
    (currentOffset = offset) => {
      setNewItemLoading(true);

      marvelService
        .getAllCharacters(currentOffset)
        .then((newChars) => onCharsLoaded(newChars, currentOffset))
        .catch(onError);
    },
    [marvelService, offset, onCharsLoaded, onError],
  );

  const onScrollEnd = useCallback(() => {
    if (newItemLoading || charEnded) return;

    const scrollBottom =
      window.scrollY + window.innerHeight >=
      document.documentElement.scrollHeight - 200;

    if (scrollBottom) {
      onRequest(offset);
    }
  }, [newItemLoading, charEnded, offset, onRequest]);

  useEffect(() => {
    let hasSavedData = false;

    try {
      const saved = localStorage.getItem("charList");

      if (saved) {
        const parsed = JSON.parse(saved);

        if (Array.isArray(parsed.chars)) {
          hasSavedData = true;

          setChars(parsed.chars);
          setOffset(parsed.offset || 0);
          setCharEnded(parsed.charEnded || false);
          setLoading(false);
        }
      }
    } catch (err) {
      console.error("Error reading saved charList:", err);
    }

    if (!hasSavedData) {
      onRequest(0);
    }
  }, [onRequest]);

  useEffect(() => {
    window.addEventListener("scrollend", onScrollEnd);

    return () => {
      window.removeEventListener("scrollend", onScrollEnd);
    };
  }, [onScrollEnd]);

  const onCharClick = (id) => {
    setSelectedCharId(id);
    onCharSelected(id);
  };

  const renderItems = (arr) => {
    const items = arr.map((item) => {
      let imgStyle = { objectFit: "cover" };

      if (
        item.thumbnail ===
        "http://i.annihil.us/u/prod/marvel/i/mg/b/40/image_not_available.jpg"
      ) {
        imgStyle = { objectFit: "unset" };
      }

      const selectedClass =
        selectedCharId === item.id ? "char__item_selected" : "";

      return (
        <li
          className={`char__item ${selectedClass}`}
          key={item.id}
          tabIndex={0}
          role="button"
          aria-pressed={selectedCharId === item.id}
          onClick={() => onCharClick(item.id)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              onCharClick(item.id);
            }
          }}
        >
          <img src={item.thumbnail} alt={item.name} style={imgStyle} />
          <div className="char__name">{item.name}</div>
        </li>
      );
    });

    return <ul className="char__grid">{items}</ul>;
  };

  const items = renderItems(chars);

  const errorMessage = error ? <ErrorMessage /> : null;
  const spinner = loading ? <Spinner /> : null;
  const content = !(loading || error) ? items : null;

  return (
    <div className="char__list">
      {errorMessage}
      {spinner}
      {content}

      <button
        className="button button__main button__long"
        disabled={newItemLoading}
        style={{ display: charEnded ? "none" : "block" }}
        onClick={() => onRequest(offset)}
      >
        <div className="inner">load more</div>
      </button>
    </div>
  );
};

CharList.propTypes = {
  onCharSelected: PropTypes.func.isRequired,
};

export default CharList;
