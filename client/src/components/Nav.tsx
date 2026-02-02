import { NavLink } from "react-router-dom";

export default function Nav() {
  return (
    <nav>
      <ul className="nav-list">
        <li>
          <NavLink to="/" end className={({ isActive }) => (isActive ? "active" : "")}>
            Dashboard
          </NavLink>
        </li>
      </ul>
    </nav>
  );
}
