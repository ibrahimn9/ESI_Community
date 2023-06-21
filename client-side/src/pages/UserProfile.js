import { Box, Stack } from "@mui/material";
import { NavBar } from "../containers/UserHome";
import { images } from "../constants";
import { useNavigate, useParams } from "react-router-dom";
import { fontWeight } from "@mui/system";
import { MdEmail } from "react-icons/md";
import { FaSchool } from "react-icons/fa";
import { IoMdSchool } from "react-icons/io";

import userServices from "../services/userServices";
import postService from "../services/postService";

import { Footer } from "../containers/Home";

import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { userBadge } from "../constants/userBadge";

import { Post, PostById } from "../components";

const UserProfile = () => {
  const [user, setUser] = useState();
  const [isFollowing, setIsFollowing] = useState(false);
  const [posts, setPosts] = useState([]);
  const [postsLength, setPostsLength] = useState(0);
  const [users, setUsers] = useState([]);
  const [selectPost, setSelectPost] = useState(true);
  const { id } = useParams();
  const loggedUser = JSON.parse(window.localStorage.getItem("loggedUser"));
  const loggedId = loggedUser.id;
  const navigate = useNavigate();
  const selectedColor = user?.brandColor || "#000000";

  const getUser = async () => {
    const { data } = await userServices.getOne(id);
    setUser(data);
    if (data.folowers.includes(loggedId)) {
      setIsFollowing(true);
    }
  };

  const getUsers = async () => {
    const { data } = await userServices.getAll();
    setUsers(data);
  };

  const getPosts = async () => {
    const posts = await postService.getAll();
    setPosts(posts);
  };

  const handleFollow = async () => {
    setIsFollowing(true);
    const { res } = await userServices.updateUser({
      ...user,
      points: user.points + 15,
    });
    const { data } = await userServices.sendFollow(id, loggedUser.token);

    const notification = {
      userId: loggedUser.id,
      text: `You reseived a follow !, you got <span className='b'>+15 XP</span> for that`,
    };
    const resp = await userServices.addNotification(
      notification,
      loggedUser.token,
      user.id
    );
  };

  const handleUnfollow = async () => {
    setIsFollowing(false);
    const { res } = await userServices.updateUser({
      ...user,
      points: user.points - 15,
    });
    const { data } = await userServices.sendUnfollow(id, loggedUser.token);
  };

  useEffect(() => {
    getUser();
    getUsers();
    getPosts();
  }, [id]);

  return (
    <Box sx={{ background: "#EDF1F2", height: "auto" }}>
      <NavBar />
      <Box
        sx={{
          display: "flex",
          justifyContent: "center",
          flexDirection: "column",
          alignItems: "center",
          mb: 4,
        }}
      >
        <Box
          sx={{ background: selectedColor, height: "140px", width: "100%" }}
        />
        <Box
          sx={{
            background: "#FDFDFD",
            height: "auto",
            borderRadius: 2,
            border: "1px solid rgba(153, 169, 183, 0.7)",
            width: { xs: "95%", md: "60%" },
            mt: -8,
            position: "relative",
            py: 2,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
          }}
        >
          <img
            src={
              user?.pic
                ? `https://drive.google.com/uc?export=view&id=${user?.pic}`
                : images.defaultUserPic
            }
            className="profile-pic"
            style={{ border: `10px solid ${selectedColor}` }}
          />
          {loggedId !== id && !isFollowing && (
            <button
              style={{
                position: "absolute",
                right: "5%",
                margin: 0,
              }}
              onClick={handleFollow}
              className="post-btn btn"
            >
              Follow
            </button>
          )}
          {loggedId === id && (
            <button
              style={{
                position: "absolute",
                right: "5%",
                margin: 0,
                background: "#F2C344",
              }}
              className="post-btn btn"
              onClick={() => navigate("/settings")}
            >
              Edit profile
            </button>
          )}
          {isFollowing && (
            <button
              style={{
                position: "absolute",
                right: "5%",
                margin: 0,
              }}
              onClick={handleUnfollow}
              className="txt-btn btn"
            >
              Following
            </button>
          )}
          <h1
            style={{
              fontWeight: "900",
              color: "#04396A",
            }}
            className="mt"
          >
            {user?.name}
          </h1>
          <p style={{ textAlign: "center", margin: "0 30px" }}>{user?.bio}</p>
          <Stack
            direction="row"
            sx={{
              justifyContent: "center",
              alignItems: "center",
              flexWrap: "wrap",
              mt: 4,
            }}
          >
            <Box sx={{ display: "flex", alignItems: "center", ml: 2, mr: 2 }}>
              <FaSchool
                style={{
                  color: "#04396A",
                  fontSize: "30px",
                }}
              />
              <span className="tags on">ESI SBA</span>
            </Box>
            <Box sx={{ display: "flex", alignItems: "center", mr: 2 }}>
              <IoMdSchool
                style={{
                  color: "#04396A",
                  fontSize: "30px",
                }}
              />
              {user?.class.class > 2 ? (
                <span className="tags on">{user?.class.class - 2}CS</span>
              ) : (
                <span className="tags on">{user?.class.class}CP</span>
              )}
            </Box>
            <Box sx={{ display: "flex", alignItems: "center" }}>
              <MdEmail
                style={{
                  color: "#04396A",
                  fontSize: "30px",
                }}
              />
              <span className="tags on">{user?.email}</span>
            </Box>
          </Stack>
          <Stack
            direction="row"
            sx={{
              justifyContent: "center",
              alignItems: "center",
              flexWrap: "wrap",
              mt: 4,
              pt: 4,
              pb: 2,
              borderTop: "1px solid rgba(153, 169, 183, 0.7)",
              width: "100%",
            }}
          >
            <Box sx={{ mr: 2 }}>
              <span>{user?.folowers.length}</span>
              <span className="tags">followers</span>
            </Box>
            <Box sx={{ mr: 2 }}>
              <span>
                {posts
                  .filter((p) => p.user === user?.id)
                  .reduce((sum, p) => sum + 1, 0)}
              </span>
              <span className="tags">posts published</span>
            </Box>
            <Box sx={{ mr: 2 }}>
              <span>{user?.points}</span>
              <span className="tags">XP</span>
            </Box>
          </Stack>
        </Box>
        <Box sx={{ width: { xs: "95%", md: "60%" }, mt: 8 }}>
          <Stack
            direction="row"
            sx={{
              justifyContent: "space-around",
              alignItems: "center",
              pb: 1,
              borderBottom: "1px solid #DEDEDE",
            }}
          >
            <button
              className={
                selectPost ? "switch-btn btn selected" : "switch-btn btn"
              }
              onClick={() => setSelectPost(true)}
            >
              Posts
            </button>
            <button
              className={
                !selectPost ? "switch-btn btn selected" : "switch-btn btn"
              }
              onClick={() => setSelectPost(false)}
            >
              Favorite
            </button>
          </Stack>
          {selectPost &&
            posts
              ?.filter((post) => post.user === user?.id)
              .map((post) => (
                <Post key={`${post.id}`} post={post} author={user} />
              ))}
          {!selectPost &&
            user?.bookmarks.map((postId) => {
              const post = posts?.find((p) => p.id === postId);
              const author = users?.find((u) => u.id === post?.user);
              if (post && author)
                return <Post key={`${postId}`} post={post} author={author} />;
            })}
        </Box>
      </Box>
      <Footer />
    </Box>
  );
};

export default UserProfile;
