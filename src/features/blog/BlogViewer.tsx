import React, { useState, useEffect } from 'react';
import { SpacerStyle } from '../../shared/styles/SpacerStyle.ts';
import { useUserStore } from '../../shared/stores/userStore.tsx';
import styles from '../../shared/css/thickScrollbar.module.css';
import Text from '../../shared/components/texts/Text.tsx';
import Spacer from '../../shared/components/spacers/Spacer.tsx';
import { onValue, ref } from 'firebase/database';
import { database } from '../../firebase-config.ts';
import { stringToTags } from '../../util/functions.tsx';
import { TextStyle } from '../../shared/styles/TextStyle.ts';
import AnimatedHorizontalLine from '../../shared/components/decorations/AnimatedHorizontalLines.tsx';
import { motion } from 'framer-motion';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import rehypeRaw from 'rehype-raw';
import BackButton from '../../shared/components/buttons/BackButton.tsx';
import { BlogItem } from './types/blogItem.tsx';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { atomDark } from 'react-syntax-highlighter/dist/esm/styles/prism';
import EditableText from '../../shared/components/editables/EditableText.tsx';
import EditableField from '../../shared/components/editables/EditableField.tsx';

type BlogViewerProps = {
  initialBlogData: BlogItem;
  onBack: () => void;
};

export default function BlogViewer({ initialBlogData, onBack }: BlogViewerProps): JSX.Element {
  const [blogPost, setBlogPost] = useState<BlogItem>(initialBlogData);
  const { isEditMode } = useUserStore();

  useEffect(() => {
    if (!blogPost.id) return;
    const blogRef = ref(database, `blogs/${blogPost.id}`);
    const unsubscribe = onValue(blogRef, (snapshot) => {
      const data = snapshot.val();
      if (data) setBlogPost({ id: blogPost.id, ...data });
    });
    return () => unsubscribe();
  }, [blogPost.id]);

  const currentTags = stringToTags(blogPost.tag);

  const contentToRender = (blogPost.content || "")
    .split('\n')
    .map(line => line === "" ? '\u200B' : line)
    .join('\n');

  return (
    <div className="w-screen flex justify-center overflow-y-auto no-scrollbar">
      <motion.div 
        className="w-full flex flex-col p-4 sm:p-8 lg:p-0 lg:max-w-[800px]"
        initial={{ opacity: 0, translateY: 50 }}
        animate={{ opacity: 1, translateY: 0 }}
        exit={{ opacity: 0, translateY: 50 }}
        transition={{ duration: 0.3 }}
      >
        <motion.div
          className='absolute top-0 sm:top-4 -left-5 sm:left-6 z-[900]'
          initial={{ opacity: 0, translateX: 50 }}
          animate={{ opacity: 1, translateX: 0 }}
          exit={{ opacity: 0, translateX: 0, transition: { delay: 0 } }}
          transition={{ duration: 0.5, delay: 0.5 }}
        >
          <BackButton onClick={onBack} />
        </motion.div>
        
        <Spacer className={SpacerStyle.Article}/>
        <EditableText
          defaultText={blogPost.title}
          className={TextStyle.Title}
          path={`blogs/${blogPost.id}`}
          field="title"
          label="Title"
          animate
          animationDuration={1500}
        />
        <Spacer className={SpacerStyle.Item}/>
        <Text text={"posted: " + blogPost.date + "\nauthor: pyxidata"} className={TextStyle.Description} />
        <Spacer className={SpacerStyle.Title}/>

        {currentTags.length > 0 && (
          <div className="flex justify-center items-center gap-2 mb-4">
            {currentTags.map((tag, index) => (
              <span key={index} className="bg-white/10 text-xs sm:text-sm px-2 py-1 border border-white/50">{tag}</span>
            ))}
          </div>
        )}

        <Spacer className={SpacerStyle.Item}/>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2, delay: 0.2 }}
        >          
          <AnimatedHorizontalLine stay/>
        </motion.div>

        <Spacer className={SpacerStyle.Title}/>

        <div className="flex w-full md:max-w-[800px] flex-col">
          {isEditMode ? (
            <div className="flex flex-col gap-4 px-4 sm:px-8 lg:px-0">
              <EditableField defaultValue={blogPost.tag || ""} path={`blogs/${blogPost.id}`} field="tag" label="tag" />
              <EditableField defaultValue={blogPost.date || ""} path={`blogs/${blogPost.id}`} field="date" label="date" type="date" />
              <EditableField defaultValue={blogPost.content || ""} path={`blogs/${blogPost.id}`} field="content" label="content" useTextArea />
            </div>
          ) : (
            <motion.div 
              className="w-full flex flex-col flex-grow"
              initial={{ opacity: 0, y: 50 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 1, delay: 0.2 }}
            >
              <div
                className={`
                  prose prose-invert max-w-none w-full text-start opacity-70 pt-4 text-xs sm:text-sm 
                  flex flex-col whitespace-pre-wrap px-4 sm:px-8 lg:px-0
                  [&_*]:m-0 [&_*]:p-0
                `}
                style={{ lineHeight: 1.2 }}
              >
                <ReactMarkdown
                  remarkPlugins={[remarkGfm]} 
                  rehypePlugins={[rehypeRaw]}
                  children={contentToRender}
                  components={{
                    p: ({children}) => <div className="min-h-[1.2em] w-full">{children}</div>,
                    h1: ({children}) => <h1 className="text-xl font-bold w-full">{children}</h1>,
                    h2: ({children}) => <h2 className="text-lg font-bold w-full">{children}</h2>,
                    h3: ({children}) => <h3 className="text-base font-bold w-full">{children}</h3>,
                    hr: () => <div className="w-full border-t border-white/20 my-4" />,

                    // Updated List Handlers
                    ul: ({children, depth}: any) => {
                      const paddingLeft = (depth || 0) * 20;
                      return <div className="flex flex-col w-full mb-2" style={{paddingLeft: `${paddingLeft}px`}}>{children}</div>;
                    },
                    ol: ({children, depth, start}: any) => {
                      return (
                        <div className="flex flex-col w-full mb-2" style={{paddingLeft: `${(depth || 0) * 20}px`}}>
                          {React.Children.map(children, (child, index) => {
                            if (React.isValidElement(child)) {
                              return React.cloneElement(child, { ...child.props, index: (start || 1) + index, ordered: true } as any);
                            }
                            return child;
                          })}
                        </div>
                      );
                    },
                    li: ({children, index, ordered}: any) => {
                      if (ordered) {
                        return (
                          <div className="flex flex-row items-start w-full mb-1">
                            <span className="mr-2 flex-shrink-0 min-w-[20px]">{index/2}.</span>
                            <div className="flex-grow">{children}</div>
                          </div>
                        );
                      }
                      return (
                        <div className="flex flex-row items-start w-full mb-1">
                          <span className="mr-2 flex-shrink-0">• </span>
                          <div className="flex-grow">{children}</div>
                        </div>
                      );
                    },
                    
                    code({ node, className, children, ...props }: any) {
                      const match = /language-(\w+)/.exec(className || '');
                      return match ? (
                        <div className="my-4 w-full overflow-hidden rounded-sm">
                          <SyntaxHighlighter
                            style={atomDark}
                            language={match[1]}
                            PreTag="div"
                            {...props}
                            customStyle={{ 
                                margin: 0, 
                                width: '100%', 
                                fontSize: '0.85rem', 
                                lineHeight: '1.4',
                                padding: '1rem' 
                            }}
                          >
                            {String(children).replace(/\n$/, '')}
                          </SyntaxHighlighter>
                        </div>
                      ) : (
                        <code className="bg-white/10 px-1 rounded mx-1" {...props}>{children}</code>
                      );
                    },
                  }}
                />
              </div>
            </motion.div>
          )}
        </div>
        &nbsp;
      </motion.div>
    </div>
  );
}