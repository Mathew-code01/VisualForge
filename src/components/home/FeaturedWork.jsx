import { motion } from "framer-motion";
// src/components/home/FeaturedWork.jsx

import { Link } from "react-router-dom";

import SmartVideo from "../SmartVideo";

import "../../styles/components/featuredWork.css";


const EASE = [0.16, 1, 0.3, 1];


const fadeUp = {
  hidden:{
    opacity:0,
    y:30,
  },

  show:{
    opacity:1,
    y:0,
    transition:{
      duration:.8,
      ease:EASE,
    },
  },
};



export default function FeaturedWork({
  projects = [],
  loading,
  shouldReduceMotion,
}) {


const motionProps = shouldReduceMotion
? {}
:
{
 initial:"hidden",
 whileInView:"show",
 viewport:{
  once:true,
  margin:"-120px"
 }
};



return (

<section
 className="section featured-work theme-light"
 data-theme="light"
>


<div className="container-wide">



<motion.div
className="featured-work__header"
variants={fadeUp}
{...motionProps}
>


<span className="eyebrow">
Selected Work
</span>


<h2>
Stories crafted
<br/>
<span className="gradient-text">
frame by frame.
</span>
</h2>


<p>

Selected work drawn from the published project archive.

</p>


</motion.div>





<div className="featured-work__list">


{
loading ? (

<div className="featured-work__empty">
Loading projects...
</div>


)

:

projects.length ?


projects.map((project,index)=>(


<motion.article

key={project.id}

className="featured-work__item"

variants={fadeUp}

{...motionProps}

>



<Link
to={`/work/${project.id}`}
className="featured-work__media-link"
>


<div
className="featured-work__media"
>


<SmartVideo

project={project}

className="featured-work__video"

/>


<div
className="featured-work__overlay"
/>


</div>


</Link>





<div className="featured-work__info">

    <span className="featured-work__number">
        0{index + 1}
    </span>

    {project.category && <span className="featured-work__category">{project.category}</span>}

    <h3>
    {project.title || "Untitled Project"}
</h3>

    {project.description && <p className="featured-work__description">{project.description}</p>}

    <div className="featured-work__meta">

        {project.duration && <span>{project.duration}</span>}

        {project.resolution && <span>{project.resolution}</span>}

    </div>

    <Link
        to={`/work/${project.id}`}
        className="featured-work__link"
    >
        View Project â†’
    </Link>

</div>


</motion.article>


))


:

(

<div className="featured-work__empty">

No projects are currently published here.

</div>

)

}



</div>


</div>


</section>

);

}
