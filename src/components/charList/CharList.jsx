import { Component } from "react";
import PropTypes from "prop-types";
import Spinner from "../spinner/Spinner";
import ErrorMessage from "../errorMessage/ErrorMessage";
import "./charList.scss";
import MarvelService from "../../services/MarvelService";

class CharList extends Component {
  state = {
    chars: [],
    loading: true,
    error: false,
    newItemLoading: false,
    offset: 0,
    charEnded: false,
    selectedCharId: null,
  };

  marvelService = new MarvelService();

  componentDidMount() {
    let hasSavedData = false;

    try {
      const saved = localStorage.getItem("charList");

      if (saved) {
        const parsed = JSON.parse(saved);

        // Validate structure before using it
        if (Array.isArray(parsed.chars)) {
          hasSavedData = true;

          this.setState({
            chars: parsed.chars,
            offset: parsed.offset || 0,
            charEnded: parsed.charEnded || false,
            loading: false,
          });
        }
      }
    } catch (err) {
      console.error("Error reading saved charList:", err);
    }

    if (!hasSavedData) {
      this.onRequest(0);
    }
    window.addEventListener("scrollend", this.onScrollEnd);
  }

  componentWillUnmount() {
    window.removeEventListener("scrollend", this.onScrollEnd);
  }

  onScrollEnd = () => {
    const { offset, newItemLoading, charEnded } = this.state;

    if (newItemLoading || charEnded) return;

    const scrollBottom =
      window.scrollY + window.innerHeight >=
      document.documentElement.scrollHeight - 200;

    if (scrollBottom) {
      this.onRequest(offset);
    }
  };

  onRequest = (offset = this.state.offset) => {
    this.onCharListLoading();
    this.marvelService
      .getAllCharacters(offset)
      .then(this.onCharsLoaded)
      .catch(this.onError);
  };

  onCharListLoading = () => {
    this.setState({
      newItemLoading: true,
    });
  };

  onCharsLoaded = (newChars) => {
    let ended = false;

    if (newChars.length < 9) {
      ended = true;
    }

    const updatedState = {
      chars: [...this.state.chars, ...newChars],
      loading: false,
      newItemLoading: false,
      offset: this.state.offset + 9,
      charEnded: ended,
    };

    this.setState(updatedState);

    localStorage.setItem(
      "charList",
      JSON.stringify({
        chars: updatedState.chars,
        offset: updatedState.offset,
        charEnded: updatedState.charEnded,
      }),
    );
  };

  updateChars = () => {
    this.marvelService
      .getAllCharacters()
      .then(this.onCharsLoaded)
      .catch(this.onError);
  };

  onError = () => {
    this.setState({
      error: true,
      loading: false,
      newItemLoading: false,
    });
  };

  onCharClick = (id) => {
    this.setState({ selectedCharId: id });
    this.props.onCharSelected(id);
  };

  renderItems(arr) {
    const items = arr.map((item) => {
      let imgStyle = { objectFit: "cover" };

      if (
        item.thumbnail ===
        "http://i.annihil.us/u/prod/marvel/i/mg/b/40/image_not_available.jpg"
      ) {
        imgStyle = { objectFit: "unset" };
      }

      const selectedClass =
        this.state.selectedCharId === item.id ? "char__item_selected" : "";

      return (
        <li
          className={`char__item ${selectedClass}`}
          key={item.id}
          tabIndex={0}
          role="button"
          aria-pressed={this.state.selectedCharId === item.id}
          onClick={() => this.onCharClick(item.id)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault();
              this.onCharClick(item.id);
            }
          }}
        >
          <img src={item.thumbnail} alt={item.name} style={imgStyle} />
          <div className="char__name">{item.name}</div>
        </li>
      );
    });

    return <ul className="char__grid">{items}</ul>;
  }

  render() {
    const { chars, loading, error, offset, newItemLoading, charEnded } =
      this.state;

    const items = this.renderItems(chars);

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
          onClick={() => this.onRequest(offset)}
        >
          <div className="inner">load more</div>
        </button>
      </div>
    );
  }
}

CharList.propTypes = {
  onCharSelected: PropTypes.func.isRequired,
};

export default CharList;
