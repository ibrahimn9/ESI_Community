import { useState, useEffect } from "react";
import { Box, Stack } from "@mui/material";
import Menu from "../containers/UserHome/Menu";
import { NavBar } from "../containers/UserHome";
import { Footer } from "../containers/Home";
import { useParams } from "react-router-dom";
import Post from "../components/Post";

import userServices from "../services/userServices";
import postService from "../services/postService";

const Search = () => {
  const { searchTerm } = useParams();
  const [users, setUsers] = useState([]);
  const [filteredPosts, setFiltredPosts] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(0);

  // the server searches titles, descriptions and tags
  const getPosts = async (nextPage = 1) => {
    const result = await postService.search(searchTerm, nextPage);
    setFiltredPosts((shown) =>
      nextPage === 1 ? result.items : shown.concat(result.items)
    );
    setTotal(result.total);
    setPage(result.page);
    setPages(result.pages);
  };

  const getUsers = async () => {
    const { data } = await userServices.getAll();
    setUsers(data);
  };

  useEffect(() => {
    getUsers();
  }, []);

  useEffect(() => {
    getPosts(1);
  }, [searchTerm]);

  if (filteredPosts.length === 0) {
    return (
      <Box>
        <NavBar />
        <Stack direction="row" sx={{ background: "#EDF1F2" }}>
          <Menu />
          <Box sx={{ flexGrow: 1, px: { xs: 4, md: 8 } }}>
            <h2 style={{ color: "#04396A" }}>
              No results found for your search term.
            </h2>
          </Box>
        </Stack>
      </Box>
    );
  }

  return (
    <Box sx={{ background: "#EDF1F2", height: "auto" }}>
      <NavBar />
      <Stack direction="row" sx={{ background: "#EDF1F2", mb: 2 }}>
        <Menu />
        <Box sx={{ flexGrow: 1, px: { xs: 4, md: 8 } }}>
          <h2 style={{ color: "#04396A" }}>
            {`Found ${total} ${total === 1 ? "post" : "posts"} that match:`}
            &nbsp;
            <span style={{ color: "#3C87F0BF", marginRight: "15px" }}>
              {searchTerm}
            </span>
          </h2>

          {filteredPosts?.map((fp) => {
            const author = users?.find((u) => fp.user === u.id);
            return <Post key={fp.id} post={fp} author={author} />;
          })}
          {page < pages && (
            <button
              type="button"
              className="navtxt-btn ds nav-btn btn"
              onClick={() => getPosts(page + 1)}
            >
              Show more
            </button>
          )}
        </Box>
      </Stack>
      <Footer />
    </Box>
  );
};

export default Search;
